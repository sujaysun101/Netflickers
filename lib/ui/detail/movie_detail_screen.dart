import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/catalog_api.dart';
import 'package:netflickers/data/movie.dart';
import 'package:netflickers/state/providers.dart';
import 'package:netflickers/ui/shell.dart';
import 'package:netflickers/ui/widgets/common.dart';
import 'package:netflickers/ui/widgets/netflix_button.dart';

class MovieDetailScreen extends ConsumerWidget {
  const MovieDetailScreen({required this.id, super.key});

  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(movieDetailProvider(id));
    return PhoneFrame(
      child: Scaffold(
        body: detail.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, stackTrace) => CenterMessage(
            icon: Icons.error_outline,
            title: 'Movie unavailable',
            detail: error is CatalogException
                ? error.message
                : 'Could not load this movie.',
            action: FilledButton(
              onPressed: () => context.pop(),
              child: const Text('Back'),
            ),
          ),
          data: (movie) => _DetailBody(movie: movie),
        ),
      ),
    );
  }
}

class _DetailBody extends ConsumerWidget {
  const _DetailBody({required this.movie});

  final Movie movie;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final saved = ref.watch(savedIdsProvider).contains(movie.id);
    final theme = Theme.of(context);
    return CustomScrollView(
      slivers: [
        SliverAppBar(
          pinned: true,
          expandedHeight: 280,
          flexibleSpace: FlexibleSpaceBar(
            background: PosterImage(url: movie.backdropUrl ?? movie.posterUrl),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(movie.title, style: theme.textTheme.headlineMedium),
                const SizedBox(height: 8),
                Text(
                  _detailMeta(movie),
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: Colors.white70,
                  ),
                ),
                if (movie.overview.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  Text(movie.overview, style: theme.textTheme.bodyLarge),
                ],
                const SizedBox(height: 24),
                NetflixButton(url: movie.netflixUrl),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () async {
                    final messenger = ScaffoldMessenger.of(context);
                    final message = await ref
                        .read(watchlistProvider.notifier)
                        .toggle(movie);
                    if (message != null && context.mounted) {
                      messenger.showSnackBar(SnackBar(content: Text(message)));
                    }
                  },
                  icon: Icon(saved ? Icons.bookmark : Icons.bookmark_border),
                  label: Text(saved ? 'Saved' : 'Save to watchlist'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

String _detailMeta(Movie movie) {
  final parts = <String>[
    if (movie.year != null) '${movie.year}',
    if (movie.genres.isNotEmpty) movie.genres.join(' · '),
    if (movie.voteAverage != null)
      '${movie.voteAverage!.toStringAsFixed(1)} rating',
    if (movie.score != null)
      movie.score! <= 1
          ? '${(movie.score! * 100).round()}% match'
          : '${movie.score!.round()}% match',
  ];
  return parts.join('  ·  ');
}
