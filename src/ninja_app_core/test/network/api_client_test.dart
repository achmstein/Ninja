import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/network/api_client.dart';

class _Tokens implements TokenSource {
  @override
  Future<String?> getAccessToken() async => 'token';

  @override
  Future<bool> refreshToken() async => false;
}

/// Answers every request with {} and keeps the headers it was sent
class _Recorder implements HttpClientAdapter {
  final sent = <Map<String, dynamic>>[];

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream, Future<void>? cancelFuture) async {
    sent.add(Map.of(options.headers));
    return ResponseBody.fromString(jsonEncode({}), 200, headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    });
  }

  @override
  void close({bool force = false}) {}
}

/// Never picks up for the first [lost] requests (the connection did not open), then answers {}
class _Flaky implements HttpClientAdapter {
  _Flaky(this.lost, {this.type = DioExceptionType.connectionTimeout});
  int lost;
  final DioExceptionType type;
  final sent = <Map<String, dynamic>>[];

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream, Future<void>? cancelFuture) async {
    sent.add(Map.of(options.headers));
    if (lost > 0) {
      lost--;
      throw DioException(requestOptions: options, type: type);
    }
    return ResponseBody.fromString(jsonEncode({}), 200, headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    });
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  late _Recorder recorder;
  late ApiClient client;

  setUp(() {
    recorder = _Recorder();
    client = ApiClient(_Tokens(), baseUrl: 'https://api.test/', branchIdGetter: () => 3);
    client.dio.httpClientAdapter = recorder;
  });

  test('sends the token, the selected branch and a request id on a change', () async {
    await client.get<dynamic>('x');
    await client.post<dynamic>('x');
    expect(recorder.sent[0]['Authorization'], 'Bearer token');
    expect(recorder.sent[0]['X-Branch-Id'], '3');
    expect(recorder.sent[0].containsKey('x-requestid'), isFalse);
    expect(recorder.sent[1]['x-requestid'], isNotEmpty);
  });

  test('a branch the call names itself wins, then an inBranch zone, then the selected one', () async {
    await client.get<dynamic>('x', headers: {'X-Branch-Id': '9'});
    await inBranch(5, () => client.get<dynamic>('x'));
    expect(recorder.sent[0]['X-Branch-Id'], '9');
    expect(recorder.sent[1]['X-Branch-Id'], '5');
  });

  test("keeps the caller's request id and headers together", () async {
    await client.post<dynamic>('x', requestId: 'r-1', headers: {'X-Extra': 'yes'});
    expect(recorder.sent.single['x-requestid'], 'r-1');
    expect(recorder.sent.single['X-Extra'], 'yes');
  });

  test('a request that never reached the server is sent again, a change under the same request id', () async {
    final flaky = _Flaky(2);
    client.dio.httpClientAdapter = flaky;
    final response = await client.post<dynamic>('x');
    expect(response.statusCode, 200);
    expect(flaky.sent, hasLength(3));
    expect(flaky.sent.map((h) => h['x-requestid']).toSet(), hasLength(1), reason: 'the server sees one request, whichever try lands');
  });

  test('a server that never picks up fails after a few tries, not for ever', () async {
    final flaky = _Flaky(99);
    client.dio.httpClientAdapter = flaky;
    await expectLater(client.get<dynamic>('x'), throwsA(isA<DioException>()));
    expect(flaky.sent, hasLength(4));
  });

  test('a connection that broke is asked again for a read, never for a change', () async {
    final read = _Flaky(1, type: DioExceptionType.connectionError);
    client.dio.httpClientAdapter = read;
    expect((await client.get<dynamic>('x')).statusCode, 200);

    final change = _Flaky(1, type: DioExceptionType.connectionError);
    client.dio.httpClientAdapter = change;
    await expectLater(client.post<dynamic>('x'), throwsA(isA<DioException>()));
    expect(change.sent, hasLength(1), reason: 'it may have reached the server: the caller decides');
  });
}
