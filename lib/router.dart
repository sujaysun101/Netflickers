import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:netflickers/ui/detail/movie_detail_screen.dart';
import 'package:netflickers/ui/discovery/discovery_screen.dart';
import 'package:netflickers/ui/feed/feed_screen.dart';
import 'package:netflickers/ui/shell.dart';
import 'package:netflickers/ui/watchlist/watchlist_screen.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      ShellRoute(
        builder: (context, state, child) => AppShell(child: child),
        routes: [
          GoRoute(path: '/', builder: (context, state) => const FeedScreen()),
          GoRoute(
            path: '/discover',
            builder: (context, state) => const DiscoveryScreen(),
          ),
          GoRoute(
            path: '/watchlist',
            builder: (context, state) => const WatchlistScreen(),
          ),
        ],
      ),
      GoRoute(
        path: '/movie/:id',
        builder: (context, state) =>
            MovieDetailScreen(id: state.pathParameters['id']!),
      ),
    ],
  );
  ref.onDispose(router.dispose);
  return router;
});
