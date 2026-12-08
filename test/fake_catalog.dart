import 'package:netflickers/data/catalog_repository.dart';
import 'package:netflickers/data/movie.dart';

class FakeCatalog implements CatalogRepository {
  FakeCatalog({
    List<Movie>? feed,
    List<Movie>? discover,
    List<Movie>? saved,
    this.movieById = const {},
  }) : feedItems = List<Movie>.of(feed ?? const []),
       discoverItems = List<Movie>.of(discover ?? const []),
       saved = List<Movie>.of(saved ?? const []);

  final List<Movie> feedItems;
  final List<Movie> discoverItems;
  final List<Movie> saved;
  final Map<String, Movie> movieById;
  final List<String> added = [];
  final List<String> removed = [];

  @override
  Future<FeedPage> feed({String? cursor, int limit = 8}) async {
    return FeedPage(items: feedItems.take(limit).toList());
  }

  @override
  Future<MoviePage> discover({
    required String query,
    int page = 1,
    int pageSize = 20,
  }) async {
    final needle = query.trim().toLowerCase();
    final matched = needle.isEmpty
        ? discoverItems
        : discoverItems
              .where((movie) => movie.title.toLowerCase().contains(needle))
              .toList();
    return MoviePage(items: matched, page: page, hasMore: false);
  }

  @override
  Future<Movie> movie(String id) async {
    final known =
        movieById[id] ??
        feedItems.where((item) => item.id == id).firstOrNull ??
        discoverItems.where((item) => item.id == id).firstOrNull ??
        saved.where((item) => item.id == id).firstOrNull;
    if (known == null) {
      throw StateError('Missing movie $id');
    }
    return known;
  }

  @override
  Future<List<Movie>> watchlist() async => List<Movie>.of(saved);

  @override
  Future<void> addToWatchlist(String movieId) async {
    added.add(movieId);
    if (saved.every((movie) => movie.id != movieId)) {
      final movie = await this.movie(movieId);
      saved.add(movie);
    }
  }

  @override
  Future<void> removeFromWatchlist(String movieId) async {
    removed.add(movieId);
    saved.removeWhere((movie) => movie.id == movieId);
  }
}
