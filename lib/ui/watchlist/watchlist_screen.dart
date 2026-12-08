import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/catalog_api.dart';
import 'package:netflickers/state/providers.dart';
import 'package:netflickers/ui/widgets/common.dart';

class WatchlistScreen extends ConsumerWidget {
  const WatchlistScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final watchlist = ref.watch(watchlistProvider);
    return watchlist.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, stackTrace) => CenterMessage(
        icon: Icons.bookmark_remove_outlined,
        title: 'Watchlist unavailable',
        detail: error is CatalogException
            ? error.message
            : 'Could not load saved movies.',
        action: FilledButton(
          onPressed: () => ref.invalidate(watchlistProvider),
          child: const Text('Try again'),
        ),
      ),
      data: (movies) {
        if (movies.isEmpty) {
          return const CenterMessage(
            icon: Icons.bookmark_border,
            title: 'Nothing saved yet',
            detail: 'Bookmark a trailer and it will show up here.',
          );
        }
        return ListView.separated(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          itemCount: movies.length,
          separatorBuilder: (context, index) => const SizedBox(height: 12),
          itemBuilder: (context, index) {
            final movie = movies[index];
            return Material(
              color: const Color(0xFF141418),
              borderRadius: BorderRadius.circular(16),
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () =>
                    context.push('/movie/${Uri.encodeComponent(movie.id)}'),
                child: Padding(
                  padding: const EdgeInsets.all(10),
                  child: Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(10),
                        child: SizedBox(
                          width: 56,
                          height: 84,
                          child: PosterImage(url: movie.artUrl),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              movie.title,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            if (movie.year != null || movie.genres.isNotEmpty)
                              Text(
                                [
                                  if (movie.year != null) '${movie.year}',
                                  if (movie.genres.isNotEmpty)
                                    movie.genres.first,
                                ].join(' · '),
                                style: Theme.of(context).textTheme.bodySmall
                                    ?.copyWith(color: Colors.white60),
                              ),
                          ],
                        ),
                      ),
                      IconButton(
                        tooltip: 'Remove ${movie.title}',
                        onPressed: () async {
                          final messenger = ScaffoldMessenger.of(context);
                          final message = await ref
                              .read(watchlistProvider.notifier)
                              .toggle(movie);
                          if (message != null && context.mounted) {
                            messenger.showSnackBar(
                              SnackBar(content: Text(message)),
                            );
                          }
                        },
                        icon: const Icon(Icons.bookmark_remove_outlined),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }
}
