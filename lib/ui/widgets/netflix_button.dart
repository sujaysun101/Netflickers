import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:netflickers/links.dart';

class NetflixButton extends ConsumerWidget {
  const NetflixButton({required this.url, super.key});

  final String? url;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final link = url;
    if (link == null) {
      return const SizedBox.shrink();
    }
    final uri = Uri.tryParse(link);
    if (uri == null) {
      return const SizedBox.shrink();
    }
    return FilledButton.icon(
      onPressed: () => _open(context, ref, uri),
      icon: const Icon(Icons.open_in_new),
      label: const Text('Watch on Netflix'),
    );
  }

  Future<void> _open(BuildContext context, WidgetRef ref, Uri uri) async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      await ref.read(externalLauncherProvider)(uri);
    } catch (error) {
      if (!context.mounted) {
        return;
      }
      final message = switch (error) {
        FormatException(:final message) => message,
        StateError(:final message) => message,
        _ => 'Could not open the Netflix page.',
      };
      messenger.showSnackBar(SnackBar(content: Text(message)));
    }
  }
}
