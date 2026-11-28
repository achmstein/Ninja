import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_client/core/auth/jwt.dart';

String _part(Map<String, Object> json) => base64Url.encode(utf8.encode(jsonEncode(json))).replaceAll('=', '');

void main() {
  test('reads the claims of a token, padding or not', () {
    final token = '${_part({'alg': 'RS256'})}.${_part({'sub': 'u1', 'email': 'a@b.c', 'name': 'Mona'})}.sig';
    expect(decodeJwtPayload(token), {'sub': 'u1', 'email': 'a@b.c', 'name': 'Mona'});
  });

  test('anything that is not a token reads as nothing', () {
    expect(decodeJwtPayload('not-a-token'), isNull);
    expect(decodeJwtPayload('a.!!!.c'), isNull);
  });
}
