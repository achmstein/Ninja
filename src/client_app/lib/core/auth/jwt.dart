import 'dart:convert';
import 'package:flutter/foundation.dart';

/// A JWT's claims, read without checking its signature (the server did): who it is for, their
/// email and name. Null for anything that is not three dot-separated parts with a JSON middle.
Map<String, dynamic>? decodeJwtPayload(String token) {
  try {
    final parts = token.split('.');
    if (parts.length != 3) return null;
    final decoded = utf8.decode(base64Url.decode(base64Url.normalize(parts[1])));
    return jsonDecode(decoded) as Map<String, dynamic>;
  } catch (e) {
    debugPrint('Error decoding JWT: $e');
    return null;
  }
}
