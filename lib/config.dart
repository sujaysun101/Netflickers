/// Runtime configuration supplied with `--dart-define`.
abstract final class ApiConfig {
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:5080',
  );

  /// Sent as `X-User-Id` so a watchlist can be stored before sign-in exists.
  static const String userId = String.fromEnvironment(
    'USER_ID',
    defaultValue: 'demo',
  );

  static String get normalizedBaseUrl {
    final trimmed = baseUrl.trim();
    if (trimmed.endsWith('/')) {
      return trimmed.substring(0, trimmed.length - 1);
    }
    return trimmed;
  }
}
