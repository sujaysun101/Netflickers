import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/catalog_api.dart';
import 'package:netflickers/data/movie.dart';
import 'package:netflickers/state/providers.dart';
import 'package:netflickers/ui/feed/trailer_stage.dart';
import 'package:netflickers/ui/widgets/common.dart';
import 'package:netflickers/ui/widgets/netflix_button.dart';

class FeedScreen extends ConsumerStatefulWidget {
  const FeedScreen({super.key});

  @override
  ConsumerState<FeedScreen> createState() => _FeedScreenState();
}

class _FeedScreenState extends ConsumerState<FeedScreen> {
  final _controller = PageController();
  var _index = 0;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final feed = ref.watch(feedProvider);
    return feed.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, stackTrace) => CenterMessage(
        icon: Icons.cloud_off,
        title: 'Feed unavailable',
        detail: error is CatalogException
            ? error.message
            : 'Could not load trailers.',
        action: FilledButton(
          onPressed: () => ref.invalidate(feedProvider),
          child: const Text('Try again'),
        ),
      ),
      data: (state) {
        if (state.items.isEmpty) {
          return CenterMessage(
            icon: Icons.movie_filter_outlined,
            title: 'No trailers yet',
            detail: 'The catalog does not have a feed to swipe through.',
            action: FilledButton(
              onPressed: () => ref.invalidate(feedProvider),
              child: const Text('Refresh'),
            ),
          );
        }
        return PageView.builder(
          controller: _controller,
          scrollDirection: Axis.vertical,
          itemCount: state.items.length,
          onPageChanged: (index) {
            setState(() => _index = index);
            if (index >= state.items.length - 2) {
              ref.read(feedProvider.notifier).loadMore();
            }
          },
          itemBuilder: (context, index) {
            return _TrailerPage(
              movie: state.items[index],
              active: index == _index,
            );
          },
        );
      },
    );
  }
}

class _TrailerPage extends ConsumerStatefulWidget {
  const _TrailerPage({required this.movie, required this.active});

  final Movie movie;
  final bool active;

  @override
  ConsumerState<_TrailerPage> createState() => _TrailerPageState();
}

class _TrailerPageState extends ConsumerState<_TrailerPage> {
  var _muted = true;

  @override
  Widget build(BuildContext context) {
    final movie = widget.movie;
    final saved = ref.watch(savedIdsProvider).contains(movie.id);
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: TrailerStage(
            movie: movie,
            active: widget.active,
            muted: _muted,
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Netflickers',
                style: theme.textTheme.labelLarge?.copyWith(
                  color: Colors.white70,
                  letterSpacing: 0.6,
                ),
              ),
              const SizedBox(height: 4),
              Text(movie.title, style: theme.textTheme.headlineSmall),
              const SizedBox(height: 6),
              Text(
                _meta(movie),
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: Colors.white70,
                ),
              ),
              if (movie.overview.isNotEmpty) ...[
                const SizedBox(height: 8),
                Text(
                  movie.overview,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodyMedium,
                ),
              ],
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(child: NetflixButton(url: movie.netflixUrl)),
                  if (movie.hasDirectTrailer) ...[
                    const SizedBox(width: 8),
                    IconButton.filledTonal(
                      tooltip: _muted ? 'Unmute' : 'Mute',
                      onPressed: () => setState(() => _muted = !_muted),
                      icon: Icon(_muted ? Icons.volume_off : Icons.volume_up),
                    ),
                  ],
                  const SizedBox(width: 8),
                  IconButton.filledTonal(
                    tooltip: saved
                        ? 'Remove from watchlist'
                        : 'Save to watchlist',
                    onPressed: () => _toggle(context, ref),
                    icon: Icon(saved ? Icons.bookmark : Icons.bookmark_border),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Future<void> _toggle(BuildContext context, WidgetRef ref) async {
    final messenger = ScaffoldMessenger.of(context);
    final message = await ref
        .read(watchlistProvider.notifier)
        .toggle(widget.movie);
    if (message != null && context.mounted) {
      messenger.showSnackBar(SnackBar(content: Text(message)));
    }
  }
}

String _meta(Movie movie) {
  final parts = <String>[
    if (movie.year != null) '${movie.year}',
    if (movie.genres.isNotEmpty) movie.genres.take(2).join(' · '),
    if (movie.voteAverage != null) movie.voteAverage!.toStringAsFixed(1),
    if (movie.score != null) _scoreLabel(movie.score!),
  ];
  return parts.join('  ·  ');
}

String _scoreLabel(double score) {
  if (score <= 1) {
    return '${(score * 100).round()}% match';
  }
  return '${score.round()}% match';
}
