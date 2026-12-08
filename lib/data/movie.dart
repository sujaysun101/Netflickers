/// A catalog title returned by the Netflickers API.
class Movie {
  const Movie({
    required this.id,
    required this.title,
    this.overview = '',
    this.year,
    this.posterUrl,
    this.backdropUrl,
    this.trailerUrl,
    this.youtubeKey,
    this.netflixUrl,
    this.genres = const [],
    this.voteAverage,
    this.score,
  });

  final String id;
  final String title;
  final String overview;
  final int? year;
  final String? posterUrl;
  final String? backdropUrl;

  /// Direct media URL (mp4, webm, or similar). Never a Netflix address.
  final String? trailerUrl;

  /// YouTube video id for an official embed. The app does not download it.
  final String? youtubeKey;

  /// External "Watch on Netflix" link. Opened in the browser, never fetched.
  final String? netflixUrl;
  final List<String> genres;
  final double? voteAverage;
  final double? score;

  bool get hasDirectTrailer {
    final url = trailerUrl;
    if (url == null) {
      return false;
    }
    final uri = Uri.tryParse(url);
    if (uri == null || !_isHttp(uri)) {
      return false;
    }
    return !isNetflixUri(uri) && !isYouTubeUri(uri);
  }

  String? get playableYoutubeKey {
    final explicit = youtubeKey;
    if (explicit != null && explicit.isNotEmpty) {
      return explicit;
    }
    return youtubeIdFromUrl(trailerUrl);
  }

  String? get artUrl => posterUrl ?? backdropUrl;

  factory Movie.fromJson(Object? json) {
    final map = asStringKeyMap(json);
    final id = _text(field(map, const ['id', 'movieId', 'tmdbId']));
    final title = _text(field(map, const ['title', 'name', 'originalTitle']));
    if (id.isEmpty || title.isEmpty) {
      throw const FormatException('Movie JSON needs an id and a title.');
    }

    var trailer = _httpUrl(
      field(map, const ['trailerUrl', 'trailer', 'previewUrl', 'videoUrl']),
    );
    var netflix = _httpUrl(
      field(map, const ['netflixUrl', 'netflixLink', 'watchUrl']),
    );
    if (trailer != null && isNetflixUrl(trailer)) {
      netflix ??= trailer;
      trailer = null;
    }

    final youtube =
        normalizeYoutubeId(
          _text(
            field(map, const [
              'youtubeKey',
              'trailerKey',
              'youtubeId',
              'youTubeKey',
            ]),
          ),
        ) ??
        youtubeIdFromUrl(trailer);
    if (youtube != null && trailer != null && isYouTubeUrl(trailer)) {
      trailer = null;
    }

    return Movie(
      id: id,
      title: title,
      overview: _text(
        field(map, const ['overview', 'description', 'synopsis']),
      ),
      year: _year(
        field(map, const ['releaseYear', 'year']),
        field(map, const ['releaseDate']),
      ),
      posterUrl: _imageUrl(
        field(map, const ['posterUrl', 'posterPath', 'poster']),
        'w500',
      ),
      backdropUrl: _imageUrl(
        field(map, const ['backdropUrl', 'backdropPath', 'backdrop']),
        'w780',
      ),
      trailerUrl: trailer,
      youtubeKey: youtube,
      netflixUrl: netflix,
      genres: _genres(field(map, const ['genres', 'genreNames'])),
      voteAverage: _number(field(map, const ['voteAverage', 'rating', 'vote'])),
      score: _number(field(map, const ['score', 'contentScore', 'rank'])),
    );
  }
}

/// A page of feed trailers. [nextCursor] is null when there is nothing more.
class FeedPage {
  const FeedPage({required this.items, this.nextCursor});

  final List<Movie> items;
  final String? nextCursor;

  bool get hasMore => nextCursor != null && nextCursor!.isNotEmpty;

  factory FeedPage.fromJson(Object? json) {
    if (json is List) {
      return FeedPage(items: _movies(json));
    }
    final map = asStringKeyMap(json);
    final cursor = _text(field(map, const ['nextCursor', 'next', 'cursor']));
    return FeedPage(
      items: _movies(field(map, const ['items', 'movies', 'results', 'data'])),
      nextCursor: cursor.isEmpty ? null : cursor,
    );
  }
}

/// One page of discovery results.
class MoviePage {
  const MoviePage({
    required this.items,
    required this.page,
    required this.hasMore,
  });

  final List<Movie> items;
  final int page;
  final bool hasMore;

  factory MoviePage.fromJson(
    Object? json, {
    required int requestedPage,
    required int pageSize,
  }) {
    if (json is List) {
      final items = _movies(json);
      return MoviePage(
        items: items,
        page: requestedPage,
        hasMore: items.length >= pageSize,
      );
    }
    final map = asStringKeyMap(json);
    final items = _movies(
      field(map, const ['items', 'movies', 'results', 'data']),
    );
    final page = _year(field(map, const ['page']), null) ?? requestedPage;
    final total = _number(
      field(map, const ['total', 'totalCount', 'totalResults']),
    );
    final hasMore = total != null
        ? page * pageSize < total
        : items.length >= pageSize;
    return MoviePage(items: items, page: page, hasMore: hasMore);
  }
}

Map<String, dynamic> asStringKeyMap(Object? json) {
  if (json is Map<String, dynamic>) {
    return json;
  }
  if (json is Map) {
    return json.map((key, value) => MapEntry(key.toString(), value));
  }
  throw const FormatException('Expected a JSON object.');
}

Object? field(Map<String, dynamic> json, List<String> names) {
  for (final name in names) {
    if (json.containsKey(name)) {
      return json[name];
    }
    final pascal = name[0].toUpperCase() + name.substring(1);
    if (json.containsKey(pascal)) {
      return json[pascal];
    }
  }
  return null;
}

List<Movie> _movies(Object? raw) {
  if (raw is! List) {
    return const [];
  }
  final movies = <Movie>[];
  for (final item in raw) {
    try {
      movies.add(Movie.fromJson(item));
    } on FormatException {
      continue;
    }
  }
  return movies;
}

String _text(Object? value) {
  if (value == null) {
    return '';
  }
  return value.toString().trim();
}

String? _httpUrl(Object? value) {
  final text = _text(value);
  if (text.isEmpty) {
    return null;
  }
  final uri = Uri.tryParse(text);
  if (uri == null || !_isHttp(uri)) {
    return null;
  }
  return text;
}

String? _imageUrl(Object? value, String size) {
  final text = _text(value);
  if (text.isEmpty) {
    return null;
  }
  if (text.startsWith('http://') || text.startsWith('https://')) {
    return text;
  }
  if (text.startsWith('/')) {
    return 'https://image.tmdb.org/t/p/$size$text';
  }
  return text;
}

int? _year(Object? year, Object? releaseDate) {
  if (year is num) {
    return year.toInt();
  }
  if (year is String) {
    final parsed = int.tryParse(year.trim());
    if (parsed != null) {
      return parsed;
    }
  }
  if (releaseDate is String && releaseDate.length >= 4) {
    return int.tryParse(releaseDate.substring(0, 4));
  }
  return null;
}

double? _number(Object? value) {
  if (value is num) {
    return value.toDouble();
  }
  if (value is String) {
    return double.tryParse(value.trim());
  }
  return null;
}

List<String> _genres(Object? value) {
  if (value is String) {
    return value
        .split(',')
        .map((part) => part.trim())
        .where((part) => part.isNotEmpty)
        .toList();
  }
  if (value is! List) {
    return const [];
  }
  final names = <String>[];
  for (final item in value) {
    if (item is String && item.trim().isNotEmpty) {
      names.add(item.trim());
    } else if (item is Map) {
      final name = _text(item['name'] ?? item['Name']);
      if (name.isNotEmpty) {
        names.add(name);
      }
    }
  }
  return names;
}

bool _isHttp(Uri uri) => uri.scheme == 'http' || uri.scheme == 'https';

bool isNetflixUrl(String url) {
  final uri = Uri.tryParse(url);
  return uri != null && isNetflixUri(uri);
}

bool isNetflixUri(Uri uri) {
  final host = uri.host.toLowerCase();
  return host == 'netflix.com' || host.endsWith('.netflix.com');
}

bool isYouTubeUrl(String url) {
  final uri = Uri.tryParse(url);
  return uri != null && isYouTubeUri(uri);
}

bool isYouTubeUri(Uri uri) {
  final host = uri.host.toLowerCase();
  return host == 'youtu.be' ||
      host.endsWith('youtube.com') ||
      host.endsWith('youtube-nocookie.com');
}

String? youtubeIdFromUrl(String? url) {
  if (url == null) {
    return null;
  }
  final uri = Uri.tryParse(url);
  if (uri == null || !isYouTubeUri(uri)) {
    return null;
  }
  if (uri.host.toLowerCase() == 'youtu.be') {
    return normalizeYoutubeId(
      uri.pathSegments.isEmpty ? null : uri.pathSegments.first,
    );
  }
  final fromQuery = normalizeYoutubeId(uri.queryParameters['v']);
  if (fromQuery != null) {
    return fromQuery;
  }
  final segments = uri.pathSegments;
  for (final marker in const ['embed', 'shorts', 'live']) {
    final index = segments.indexOf(marker);
    if (index >= 0 && index + 1 < segments.length) {
      return normalizeYoutubeId(segments[index + 1]);
    }
  }
  return null;
}

String? normalizeYoutubeId(String? raw) {
  if (raw == null) {
    return null;
  }
  final id = raw.trim();
  if (RegExp(r'^[A-Za-z0-9_-]{6,}$').hasMatch(id)) {
    return id;
  }
  return null;
}
