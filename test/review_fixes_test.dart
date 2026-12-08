import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/catalog_api.dart';
import 'package:netflickers/data/catalog_repository.dart';
import 'package:netflickers/data/movie.dart';
import 'package:netflickers/state/providers.dart';
import 'package:netflickers/ui/discovery/discovery_screen.dart';

import 'fake_catalog.dart';

void main() {
  testWidgets('discover shows the query that produced the results', (
    tester,
  ) async {
    final catalog = FakeCatalog(
      discover: const [
        Movie(id: 'sintel', title: 'Sintel'),
        Movie(id: 'bunny', title: 'Big Buck Bunny'),
      ],
    );
    final container = ProviderContainer(
      overrides: [catalogRepositoryProvider.overrideWithValue(catalog)],
    );
    addTearDown(container.dispose);
    final visible = ValueNotifier(true);
    addTearDown(visible.dispose);

    Widget app() {
      return UncontrolledProviderScope(
        container: container,
        child: ValueListenableBuilder<bool>(
          valueListenable: visible,
          builder: (context, show, _) {
            return MaterialApp(
              home: Scaffold(
                body: show ? const DiscoveryScreen() : const SizedBox.shrink(),
              ),
            );
          },
        ),
      );
    }

    await tester.pumpWidget(app());
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Sintel');
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();

    visible.value = false;
    await tester.pumpWidget(app());
    visible.value = true;
    await tester.pumpWidget(app());
    await tester.pumpAndSettle();

    final field = tester.widget<TextField>(find.byType(TextField));
    expect(field.controller?.text, 'Sintel');
    expect(find.text('Big Buck Bunny'), findsNothing);
    expect(find.text('Sintel'), findsWidgets);
  });

  test('a failed page for an old search does not stop the new one', () async {
    final catalog = _PagingCatalog();
    catalog.hold('old', 2);
    catalog.failOnRelease.add('old:2');
    final container = ProviderContainer(
      overrides: [catalogRepositoryProvider.overrideWithValue(catalog)],
    );
    addTearDown(container.dispose);

    container.read(discoveryQueryProvider.notifier).update('old');
    final first = await container.read(discoveryProvider.future);
    expect(first.hasMore, isTrue);

    final loading = container.read(discoveryProvider.notifier).loadMore();
    container.read(discoveryQueryProvider.notifier).update('new');
    final second = await container.read(discoveryProvider.future);
    expect(second.query, 'new');
    expect(second.hasMore, isTrue);

    catalog.release('old', 2);
    await loading;

    final latest = container.read(discoveryProvider).asData!.value;
    expect(latest.query, 'new');
    expect(latest.hasMore, isTrue);
  });

  test('a failed removal does not restore a title removed later', () async {
    const first = Movie(id: 'a', title: 'Alpha');
    const second = Movie(id: 'b', title: 'Beta');
    final catalog = _GatedWatchlist(saved: const [first, second]);
    catalog.holdRemove('a');
    catalog.failRemoves.add('a');
    final container = ProviderContainer(
      overrides: [catalogRepositoryProvider.overrideWithValue(catalog)],
    );
    addTearDown(container.dispose);
    await container.read(watchlistProvider.future);

    final removeFirst = container
        .read(watchlistProvider.notifier)
        .toggle(first);
    final removeSecond = container
        .read(watchlistProvider.notifier)
        .toggle(second);
    catalog.releaseRemove('a');

    expect(await removeFirst, isNotNull);
    expect(await removeSecond, isNull);
    expect(
      container.read(watchlistProvider).asData!.value.map((movie) => movie.id),
      ['a'],
    );
  });
}

class _PagingCatalog implements CatalogRepository {
  final Map<String, Completer<void>> _holds = {};
  final Set<String> failOnRelease = {};

  void hold(String query, int page) {
    _holds['$query:$page'] = Completer<void>();
  }

  void release(String query, int page) {
    _holds['$query:$page']!.complete();
  }

  @override
  Future<MoviePage> discover({
    required String query,
    int page = 1,
    int pageSize = 20,
  }) async {
    final key = '$query:$page';
    final hold = _holds[key];
    if (hold != null) {
      await hold.future;
    }
    if (failOnRelease.contains(key)) {
      throw CatalogException('Page failed.');
    }
    return MoviePage(
      items: [Movie(id: '$query-$page', title: '$query $page')],
      page: page,
      hasMore: true,
    );
  }

  @override
  Future<FeedPage> feed({String? cursor, int limit = 8}) async =>
      const FeedPage(items: []);

  @override
  Future<Movie> movie(String id) => throw UnimplementedError();

  @override
  Future<List<Movie>> watchlist() async => const [];

  @override
  Future<void> addToWatchlist(String movieId) async {}

  @override
  Future<void> removeFromWatchlist(String movieId) async {}
}

class _GatedWatchlist implements CatalogRepository {
  _GatedWatchlist({required List<Movie> saved}) : saved = List<Movie>.of(saved);

  final List<Movie> saved;
  final Map<String, Completer<void>> _holds = {};
  final Set<String> failRemoves = {};

  void holdRemove(String id) {
    _holds[id] = Completer<void>();
  }

  void releaseRemove(String id) {
    _holds[id]!.complete();
  }

  @override
  Future<List<Movie>> watchlist() async => List<Movie>.of(saved);

  @override
  Future<void> removeFromWatchlist(String movieId) async {
    final hold = _holds[movieId];
    if (hold != null) {
      await hold.future;
    }
    if (failRemoves.contains(movieId)) {
      throw CatalogException('Could not remove $movieId.');
    }
    saved.removeWhere((movie) => movie.id == movieId);
  }

  @override
  Future<void> addToWatchlist(String movieId) async {}

  @override
  Future<FeedPage> feed({String? cursor, int limit = 8}) async =>
      const FeedPage(items: []);

  @override
  Future<MoviePage> discover({
    required String query,
    int page = 1,
    int pageSize = 20,
  }) async {
    return const MoviePage(items: [], page: 1, hasMore: false);
  }

  @override
  Future<Movie> movie(String id) => throw UnimplementedError();
}
