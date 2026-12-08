import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:netflickers/data/catalog_repository.dart';
import 'package:netflickers/data/movie.dart';

/// Failure talking to the catalog API. [message] is safe to show in the UI.
class CatalogException implements Exception {
  CatalogException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

/// Dio client for the feed, discovery, movie detail, and watchlist routes.
class CatalogApi implements CatalogRepository {
  CatalogApi(this._dio);

  final Dio _dio;

  @override
  Future<FeedPage> feed({String? cursor, int limit = 8}) {
    return _guard(() async {
      final response = await _dio.get<Object?>(
        '/api/feed',
        queryParameters: <String, Object?>{
          'limit': limit,
          if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
        },
      );
      return FeedPage.fromJson(_decode(response.data));
    });
  }

  @override
  Future<MoviePage> discover({
    required String query,
    int page = 1,
    int pageSize = 20,
  }) {
    return _guard(() async {
      final response = await _dio.get<Object?>(
        '/api/movies',
        queryParameters: <String, Object?>{
          if (query.trim().isNotEmpty) 'query': query.trim(),
          'page': page,
          'pageSize': pageSize,
        },
      );
      return MoviePage.fromJson(
        _decode(response.data),
        requestedPage: page,
        pageSize: pageSize,
      );
    });
  }

  @override
  Future<Movie> movie(String id) {
    return _guard(() async {
      final response = await _dio.get<Object?>(
        '/api/movies/${Uri.encodeComponent(id)}',
      );
      return Movie.fromJson(_decode(response.data));
    });
  }

  @override
  Future<List<Movie>> watchlist() {
    return _guard(() async {
      final response = await _dio.get<Object?>('/api/watchlist');
      return FeedPage.fromJson(_decode(response.data)).items;
    });
  }

  @override
  Future<void> addToWatchlist(String movieId) {
    return _guard(() async {
      try {
        await _dio.post<Object?>(
          '/api/watchlist',
          data: <String, String>{'movieId': movieId},
        );
      } on DioException catch (error) {
        if (error.response?.statusCode == 409) {
          return;
        }
        rethrow;
      }
    });
  }

  @override
  Future<void> removeFromWatchlist(String movieId) {
    return _guard(() async {
      await _dio.delete<Object?>(
        '/api/watchlist/${Uri.encodeComponent(movieId)}',
      );
    });
  }

  Future<T> _guard<T>(Future<T> Function() run) async {
    try {
      return await run();
    } on CatalogException {
      rethrow;
    } on DioException catch (error) {
      throw CatalogException(
        describeTransportError(error),
        statusCode: error.response?.statusCode,
      );
    } on FormatException catch (error) {
      throw CatalogException(error.message);
    }
  }

  Object? _decode(Object? data) {
    if (data is String && data.trim().isNotEmpty) {
      return jsonDecode(data);
    }
    return data;
  }
}

/// Turns a Dio failure into a short sentence for an error pane or snackbar.
String describeTransportError(DioException error) {
  final data = error.response?.data;
  if (data is Map) {
    final map = asStringKeyMap(data);
    for (final key in const ['detail', 'message', 'title']) {
      final text = field(map, [key])?.toString().trim() ?? '';
      if (text.isNotEmpty && text.toLowerCase() != 'null') {
        return text;
      }
    }
  }
  final status = error.response?.statusCode;
  if (status == 401 || status == 403) {
    return 'The API refused this request.';
  }
  if (status != null) {
    return 'The API returned status $status.';
  }
  if (error.type == DioExceptionType.connectionError ||
      error.type == DioExceptionType.connectionTimeout ||
      error.type == DioExceptionType.receiveTimeout) {
    final base = error.requestOptions.baseUrl;
    return 'Cannot reach the API${base.isEmpty ? '' : ' at $base'}.';
  }
  return 'Something went wrong talking to the API.';
}
