import 'package:netflickers/data/movie.dart';

/// Catalog calls the Flutter web app makes against the Netflickers API.
abstract interface class CatalogRepository {
  Future<FeedPage> feed({String? cursor, int limit = 8});

  Future<MoviePage> discover({
    required String query,
    int page = 1,
    int pageSize = 20,
  });

  Future<Movie> movie(String id);

  Future<List<Movie>> watchlist();

  Future<void> addToWatchlist(String movieId);

  Future<void> removeFromWatchlist(String movieId);
}
