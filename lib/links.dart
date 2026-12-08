import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

/// Opens an http(s) URL outside the app. Netflix pages are never downloaded.
typedef ExternalLauncher = Future<void> Function(Uri url);

final externalLauncherProvider = Provider<ExternalLauncher>(
  (ref) => launchExternalUrl,
);

Future<void> launchExternalUrl(Uri url) async {
  final scheme = url.scheme.toLowerCase();
  if (scheme != 'https' && scheme != 'http') {
    throw const FormatException('Only web links can be opened.');
  }
  final launched = await launchUrl(
    url,
    mode: LaunchMode.externalApplication,
    webOnlyWindowName: '_blank',
  );
  if (!launched) {
    throw StateError('The browser did not open this link.');
  }
}
