import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:netflickers/config.dart';
import 'package:netflickers/data/catalog_api.dart';
import 'package:netflickers/data/catalog_repository.dart';
import 'package:netflickers/data/movie.dart';

final dioProvider = Provider<Dio>((ref) {
  final dio = Dio(
    BaseOptions(
      baseUrl: ApiConfig.normalizedBaseUrl,
      connectTimeout: const Duration(seconds: 8),
      receiveTimeout: const Duration(seconds: 20),
      headers: <String, String>{
        'Accept': 'application/json',
        'X-User-Id': ApiConfig.userId,
      },
    ),
  );
  ref.onDispose(dio.close);
  return dio;
});

final catalogRepositoryProvider = Provider<CatalogRepository>(
  (ref) => CatalogApi(ref.watch(dioProvider)),
);

class FeedState {
  const FeedState({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
    this.loadingMore = false,
    this.loadMoreError,
  });

  final List<Movie> items;
  final String? nextCursor;
  final bool hasMore;
  final bool loadingMore;
  final String? loadMoreError;
}

class FeedController extends AsyncNotifier<FeedState> {
  static const _pageSize = 8;

  @override
  Future<FeedState> build() async {
    final page = await ref
        .watch(catalogRepositoryProvider)
        .feed(limit: _pageSize);
    return FeedState(
      items: page.items,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    );
  }

  Future<void> loadMore() async {
    final current = state.asData?.value;
    if (current == null || !current.hasMore || current.loadingMore) {
      return;
    }
    state = AsyncData(
      FeedState(
        items: current.items,
        nextCursor: current.nextCursor,
        hasMore: current.hasMore,
        loadingMore: true,
      ),
    );
    try {
      final page = await ref
          .read(catalogRepositoryProvider)
          .feed(cursor: current.nextCursor, limit: _pageSize);
      final latest = state.asData?.value;
      if (latest == null) {
        return;
      }
      final seen = latest.items.map((movie) => movie.id).toSet();
      state = AsyncData(
        FeedState(
          items: [
            ...latest.items,
            for (final movie in page.items)
              if (seen.add(movie.id)) movie,
          ],
          nextCursor: page.nextCursor,
          hasMore: page.hasMore,
        ),
      );
    } on CatalogException catch (error) {
      final latest = state.asData?.value ?? current;
      state = AsyncData(
        FeedState(
          items: latest.items,
          nextCursor: latest.nextCursor,
          hasMore: latest.hasMore,
          loadMoreError: error.message,
        ),
      );
    }
  }

  Future<void> refresh() async {
    ref.invalidateSelf();
    await future;
  }
}

final feedProvider = AsyncNotifierProvider<FeedController, FeedState>(
  FeedController.new,
);

class DiscoveryState {
  const DiscoveryState({
    required this.query,
    required this.items,
    required this.page,
    required this.hasMore,
    this.loadingMore = false,
  });

  final String query;
  final List<Movie> items;
  final int page;
  final bool hasMore;
  final bool loadingMore;
}

class DiscoveryQuery extends Notifier<String> {
  @override
  String build() => '';

  void update(String value) => state = value;
}

final discoveryQueryProvider = NotifierProvider<DiscoveryQuery, String>(
  DiscoveryQuery.new,
);

class DiscoveryController extends AsyncNotifier<DiscoveryState> {
  static const _pageSize = 20;

  @override
  Future<DiscoveryState> build() async {
    final query = ref.watch(discoveryQueryProvider);
    final page = await ref
        .watch(catalogRepositoryProvider)
        .discover(query: query, page: 1, pageSize: _pageSize);
    return DiscoveryState(
      query: query,
      items: page.items,
      page: page.page,
      hasMore: page.hasMore,
    );
  }

  Future<void> loadMore() async {
    final current = state.asData?.value;
    if (current == null || !current.hasMore || current.loadingMore) {
      return;
    }
    state = AsyncData(
      DiscoveryState(
        query: current.query,
        items: current.items,
        page: current.page,
        hasMore: true,
        loadingMore: true,
      ),
    );
    try {
      final page = await ref
          .read(catalogRepositoryProvider)
          .discover(
            query: current.query,
            page: current.page + 1,
            pageSize: _pageSize,
          );
      final latest = state.asData?.value;
      if (latest == null || latest.query != current.query) {
        return;
      }
      final seen = latest.items.map((movie) => movie.id).toSet();
      final added = [
        for (final movie in page.items)
          if (seen.add(movie.id)) movie,
      ];
      state = AsyncData(
        DiscoveryState(
          query: latest.query,
          items: [...latest.items, ...added],
          page: page.page,
          hasMore: added.isNotEmpty && page.hasMore,
        ),
      );
    } on CatalogException {
      final latest = state.asData?.value;
      if (latest == null || latest.query != current.query) {
        return;
      }
      state = AsyncData(
        DiscoveryState(
          query: latest.query,
          items: latest.items,
          page: latest.page,
          hasMore: false,
        ),
      );
    }
  }
}

final discoveryProvider =
    AsyncNotifierProvider<DiscoveryController, DiscoveryState>(
      DiscoveryController.new,
    );

class WatchlistController extends AsyncNotifier<List<Movie>> {
  Future<void> _queue = Future<void>.value();

  @override
  Future<List<Movie>> build() {
    return ref.watch(catalogRepositoryProvider).watchlist();
  }

  /// Runs one mutation at a time. A failure puts only that title back.
  Future<String?> toggle(Movie movie) {
    final done = _queue.then((_) => _toggle(movie));
    _queue = done.then((_) {}, onError: (_, _) {});
    return done;
  }

  Future<String?> _toggle(Movie movie) async {
    if (!ref.mounted) {
      return null;
    }
    List<Movie> current;
    try {
      current = state.value ?? await future;
    } catch (_) {
      current = state.value ?? const [];
    }
    final saved = current.any((item) => item.id == movie.id);
    final next = saved
        ? current.where((item) => item.id != movie.id).toList()
        : [...current, movie];
    state = AsyncData(next);
    try {
      final api = ref.read(catalogRepositoryProvider);
      if (saved) {
        await api.removeFromWatchlist(movie.id);
      } else {
        await api.addToWatchlist(movie.id);
      }
      return null;
    } on CatalogException catch (error) {
      _undo(movie, wasSaved: saved);
      return error.message;
    } catch (_) {
      _undo(movie, wasSaved: saved);
      return 'Could not update your watchlist.';
    }
  }

  void _undo(Movie movie, {required bool wasSaved}) {
    if (!ref.mounted) {
      return;
    }
    final latest = List<Movie>.of(state.value ?? const <Movie>[]);
    if (wasSaved) {
      if (latest.every((item) => item.id != movie.id)) {
        latest.add(movie);
      }
    } else {
      latest.removeWhere((item) => item.id == movie.id);
    }
    state = AsyncData(latest);
  }
}

final watchlistProvider =
    AsyncNotifierProvider<WatchlistController, List<Movie>>(
      WatchlistController.new,
    );

final savedIdsProvider = Provider<Set<String>>((ref) {
  final items = ref.watch(watchlistProvider).asData?.value ?? const <Movie>[];
  return {for (final movie in items) movie.id};
});

final movieDetailProvider = FutureProvider.family<Movie, String>((ref, id) {
  return ref.watch(catalogRepositoryProvider).movie(id);
});
