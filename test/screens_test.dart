import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/movie.dart';
import 'package:netflickers/links.dart';
import 'package:netflickers/state/providers.dart';
import 'package:netflickers/ui/feed/feed_screen.dart';
import 'package:netflickers/ui/watchlist/watchlist_screen.dart';

import 'fake_catalog.dart';

void main() {
  final trailer = Movie(
    id: '1',
    title: 'Night Market',
    overview: 'A short walk through a city that never closes.',
    year: 2022,
    trailerUrl: 'https://cdn.example/night.mp4',
    netflixUrl: 'https://www.netflix.com/title/1',
    genres: const ['Drama'],
    voteAverage: 8.1,
  );

  testWidgets('feed opens Netflix externally and saves the title', (
    tester,
  ) async {
    final catalog = FakeCatalog(feed: [trailer]);
    final opened = <Uri>[];
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          catalogRepositoryProvider.overrideWithValue(catalog),
          externalLauncherProvider.overrideWithValue(
            (uri) async => opened.add(uri),
          ),
        ],
        child: const MaterialApp(home: Scaffold(body: FeedScreen())),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Night Market'), findsOneWidget);
    expect(find.textContaining('2022'), findsOneWidget);

    await tester.tap(find.text('Watch on Netflix'));
    await tester.pump();
    expect(opened, [Uri.parse('https://www.netflix.com/title/1')]);

    await tester.tap(find.byTooltip('Save to watchlist'));
    await tester.pumpAndSettle();
    expect(catalog.added, ['1']);
    expect(find.byIcon(Icons.bookmark), findsOneWidget);
  });

  testWidgets('watchlist removes a saved movie', (tester) async {
    final catalog = FakeCatalog(saved: [trailer]);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [catalogRepositoryProvider.overrideWithValue(catalog)],
        child: const MaterialApp(home: Scaffold(body: WatchlistScreen())),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Night Market'), findsOneWidget);
    await tester.tap(find.byTooltip('Remove Night Market'));
    await tester.pumpAndSettle();

    expect(catalog.removed, ['1']);
    expect(find.text('Nothing saved yet'), findsOneWidget);
  });
}
