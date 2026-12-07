import 'package:dio/dio.dart';
import '../config/app_config.dart';

/// The business's sign-in (Keycloak) and the platform's registration, as calls: each posts what
/// it is asked to and returns the answer, or throws Dio's error. What an answer means is the
/// sign-in service's to say.
class IdentityClient {
  final Dio _dio = Dio(BaseOptions(
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 10),
  ));

  String get tokenEndpoint => '${AppConfig.identityUrl}/protocol/openid-connect/token';
  String get _logoutEndpoint => '${AppConfig.identityUrl}/protocol/openid-connect/logout';

  static final _form = Options(contentType: Headers.formUrlEncodedContentType);

  /// The password grant, which the phone sign-in rides too (its fields in place of a password)
  Future<Response<dynamic>> passwordGrant(Map<String, String> fields) => _dio.post<dynamic>(
        tokenEndpoint,
        data: {
          'grant_type': 'password',
          'client_id': AppConfig.clientId,
          'scope': AppConfig.scopes.join(' '),
          ...fields,
        },
        options: _form,
      );

  /// Google's or Apple's token traded for the business's own
  Future<Response<dynamic>> exchange(String socialToken, String tokenType, String issuer) => _dio.post<dynamic>(
        tokenEndpoint,
        data: {
          'grant_type': 'urn:ietf:params:oauth:grant-type:token-exchange',
          'client_id': AppConfig.clientId,
          'subject_token': socialToken,
          'subject_token_type': tokenType,
          'subject_issuer': issuer,
          'scope': AppConfig.scopes.join(' '),
        },
        options: _form,
      );

  Future<Response<dynamic>> refresh(String refreshToken) => _dio.post<dynamic>(
        tokenEndpoint,
        data: {'grant_type': 'refresh_token', 'client_id': AppConfig.clientId, 'refresh_token': refreshToken},
        options: _form,
      );

  /// An account the email already has, linked to Google once Google vouches for [accessToken]
  Future<void> linkGoogle(String accessToken) => _dio.post<dynamic>(
        '${AppConfig.keycloakUrl}/api/control/social/google/link',
        data: {'realm': AppConfig.keycloakRealm, 'accessToken': accessToken},
      );

  Future<Response<dynamic>> register(Map<String, String> fields) => _dio.post<dynamic>(
        '${AppConfig.bffBaseUrl}/api/identity/register',
        data: fields,
        options: Options(contentType: Headers.jsonContentType),
      );

  Future<void> logout(String refreshToken) => _dio.post<dynamic>(
        _logoutEndpoint,
        data: {'client_id': AppConfig.clientId, 'refresh_token': refreshToken},
        options: _form,
      );

  /// The signed-in customer's name and number as the platform keeps them
  Future<Response<dynamic>> myProfile({required String? accessToken}) => _dio.get<dynamic>(
        '${AppConfig.bffBaseUrl}/api/identity/my-profile',
        options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
      );

  /// A signed-in customer proving [fields]' phone is theirs: `phone` alone has a code sent, with `code`
  /// the right one proves it (src/keycloak-phone, prove). The answer's `result` says what came of it
  Future<Response<dynamic>> provePhone(Map<String, String> fields, {required String? accessToken}) => _dio.post<dynamic>(
        '${AppConfig.identityUrl}/phone-sign-in/prove',
        data: fields,
        options: Options(contentType: Headers.formUrlEncodedContentType, headers: {'Authorization': 'Bearer $accessToken'}),
      );

  /// The signed-in account folded into the account of the number it proved a moment ago (prove said merge)
  Future<void> mergeIntoProved({required String? accessToken}) => _dio.post<dynamic>(
        '${AppConfig.bffBaseUrl}/api/identity/me/merge-into-proved',
        options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
      );

  Future<void> updateProfile(Map<String, Object?> fields, {required String? accessToken}) => _dio.post<dynamic>(
        '${AppConfig.bffBaseUrl}/api/identity/update-profile',
        data: fields,
        options: Options(contentType: Headers.jsonContentType, headers: {'Authorization': 'Bearer $accessToken'}),
      );
}
