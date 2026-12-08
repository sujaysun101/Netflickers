import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:netflickers/data/catalog_api.dart';
import 'package:netflickers/data/movie.dart';

void main() {
  test('parses a catalog movie and refuses to treat Netflix as a trailer', () {
    final movie = Movie.fromJson({
      'id': 42,
      'title': 'Example',
      'overview': 'A preview.',
      'releaseDate': '2024-05-01',
      'posterPath': '/poster.jpg',
      'backdropUrl': 'https://cdn.example/backdrop.jpg',
      'trailerUrl': 'https://www.netflix.com/watch/42',
      'youtubeKey': 'abc_def',
      'netflixUrl': 'https://www.netflix.com/title/42',
      'genres': [
        {'name': 'Drama'},
        'Thriller',
      ],
      'voteAverage': 7.5,
      'score': 0.82,
    });

    expect(movie.id, '42');
    expect(movie.year, 2024);
    expect(movie.posterUrl, 'https://image.tmdb.org/t/p/w500/poster.jpg');
    expect(movie.backdropUrl, 'https://cdn.example/backdrop.jpg');
    expect(movie.trailerUrl, isNull);
    expect(movie.hasDirectTrailer, isFalse);
    expect(movie.playableYoutubeKey, 'abc_def');
    expect(movie.netflixUrl, 'https://www.netflix.com/title/42');
    expect(movie.genres, ['Drama', 'Thriller']);
    expect(movie.score, 0.82);
  });

  test('plays a direct media URL and extracts a YouTube id', () {
    final movie = Movie.fromJson({
      'id': 'm1',
      'name': 'Clip',
      'trailer': 'https://cdn.example/trailers/clip.mp4',
      'watchUrl': 'https://www.netflix.com/title/m1',
    });
    expect(movie.hasDirectTrailer, isTrue);
    expect(movie.title, 'Clip');
    expect(movie.netflixUrl, 'https://www.netflix.com/title/m1');

    final embedded = Movie.fromJson({
      'id': 'm2',
      'title': 'Embed',
      'videoUrl': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });
    expect(embedded.hasDirectTrailer, isFalse);
    expect(embedded.playableYoutubeKey, 'dQw4w9WgXcQ');
  });

  test('parses a feed page from an item envelope', () {
    final page = FeedPage.fromJson({
      'items': [
        {'id': 'a', 'title': 'One'},
        {'title': 'missing id'},
      ],
      'nextCursor': 'cursor-2',
    });
    expect(page.items.map((movie) => movie.id), ['a']);
    expect(page.hasMore, isTrue);
  });

  test('describes a connection failure with the API base URL', () {
    final message = describeTransportError(
      DioException(
        requestOptions: RequestOptions(
          path: '/api/feed',
          baseUrl: 'http://localhost:5080',
        ),
        type: DioExceptionType.connectionError,
      ),
    );
    expect(message, 'Cannot reach the API at http://localhost:5080.');
  });
}
