import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/data/catalog_api.dart';
import 'package:netflickers/state/providers.dart';
import 'package:netflickers/ui/widgets/common.dart';

class DiscoveryScreen extends ConsumerStatefulWidget {
  const DiscoveryScreen({super.key});

  @override
  ConsumerState<DiscoveryScreen> createState() => _DiscoveryScreenState();
}

class _DiscoveryScreenState extends ConsumerState<DiscoveryScreen> {
  late final TextEditingController _search;
  Timer? _debounce;

  @override
  void initState() {
    super.initState();
    _search = TextEditingController(text: ref.read(discoveryQueryProvider));
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final discovery = ref.watch(discoveryProvider);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: TextField(
            controller: _search,
            textInputAction: TextInputAction.search,
            decoration: const InputDecoration(
              hintText: 'Search movies',
              prefixIcon: Icon(Icons.search),
              border: OutlineInputBorder(),
              isDense: true,
            ),
            onChanged: (value) {
              _debounce?.cancel();
              _debounce = Timer(const Duration(milliseconds: 350), () {
                ref.read(discoveryQueryProvider.notifier).update(value);
              });
            },
          ),
        ),
        Expanded(
          child: discovery.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, stackTrace) => CenterMessage(
              icon: Icons.search_off,
              title: 'Search failed',
              detail: error is CatalogException
                  ? error.message
                  : 'Could not load movies.',
              action: FilledButton(
                onPressed: () => ref.invalidate(discoveryProvider),
                child: const Text('Try again'),
              ),
            ),
            data: (state) {
              if (state.items.isEmpty) {
                return CenterMessage(
                  icon: Icons.travel_explore,
                  title: state.query.isEmpty
                      ? 'Nothing to browse'
                      : 'No matches',
                  detail: state.query.isEmpty
                      ? 'The catalog did not return any movies.'
                      : 'Try a different title.',
                );
              }
              return GridView.builder(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  mainAxisSpacing: 16,
                  crossAxisSpacing: 12,
                  childAspectRatio: 0.58,
                ),
                itemCount: state.items.length + (state.loadingMore ? 1 : 0),
                itemBuilder: (context, index) {
                  if (index >= state.items.length) {
                    return const Center(child: CircularProgressIndicator());
                  }
                  if (index >= state.items.length - 4) {
                    WidgetsBinding.instance.addPostFrameCallback((_) {
                      ref.read(discoveryProvider.notifier).loadMore();
                    });
                  }
                  final movie = state.items[index];
                  return InkWell(
                    onTap: () =>
                        context.push('/movie/${Uri.encodeComponent(movie.id)}'),
                    borderRadius: BorderRadius.circular(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: PosterImage(url: movie.artUrl),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          movie.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleSmall,
                        ),
                        if (movie.year != null)
                          Text(
                            '${movie.year}',
                            style: Theme.of(context).textTheme.bodySmall
                                ?.copyWith(color: Colors.white60),
                          ),
                      ],
                    ),
                  );
                },
              );
            },
          ),
        ),
      ],
    );
  }
}
