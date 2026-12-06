// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'service_requests.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$ServiceRequest {

 int get id; String get userName;/// The place the request came from, as the server resolved it
 int? get placeId; LocalizedText? get placeName; PlaceKind? get placeKind;/// The rate option a changeOption request asks for
 String? get optionCode;/// The order an arrived request is for, collected from the counter
 int? get orderId; ServiceRequestType get requestType; ServiceRequestStatus get status; DateTime get createdAt;/// Who picked it up, once someone has
 String? get acknowledgedBy;
/// Create a copy of ServiceRequest
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$ServiceRequestCopyWith<ServiceRequest> get copyWith => _$ServiceRequestCopyWithImpl<ServiceRequest>(this as ServiceRequest, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is ServiceRequest&&(identical(other.id, id) || other.id == id)&&(identical(other.userName, userName) || other.userName == userName)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.optionCode, optionCode) || other.optionCode == optionCode)&&(identical(other.orderId, orderId) || other.orderId == orderId)&&(identical(other.requestType, requestType) || other.requestType == requestType)&&(identical(other.status, status) || other.status == status)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.acknowledgedBy, acknowledgedBy) || other.acknowledgedBy == acknowledgedBy));
}


@override
int get hashCode => Object.hash(runtimeType,id,userName,placeId,placeName,placeKind,optionCode,orderId,requestType,status,createdAt,acknowledgedBy);

@override
String toString() {
  return 'ServiceRequest(id: $id, userName: $userName, placeId: $placeId, placeName: $placeName, placeKind: $placeKind, optionCode: $optionCode, orderId: $orderId, requestType: $requestType, status: $status, createdAt: $createdAt, acknowledgedBy: $acknowledgedBy)';
}


}

/// @nodoc
abstract mixin class $ServiceRequestCopyWith<$Res>  {
  factory $ServiceRequestCopyWith(ServiceRequest value, $Res Function(ServiceRequest) _then) = _$ServiceRequestCopyWithImpl;
@useResult
$Res call({
 int id, String userName, int? placeId, LocalizedText? placeName, PlaceKind? placeKind, String? optionCode, int? orderId, ServiceRequestType requestType, ServiceRequestStatus status, DateTime createdAt, String? acknowledgedBy
});


$LocalizedTextCopyWith<$Res>? get placeName;

}
/// @nodoc
class _$ServiceRequestCopyWithImpl<$Res>
    implements $ServiceRequestCopyWith<$Res> {
  _$ServiceRequestCopyWithImpl(this._self, this._then);

  final ServiceRequest _self;
  final $Res Function(ServiceRequest) _then;

/// Create a copy of ServiceRequest
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? userName = null,Object? placeId = freezed,Object? placeName = freezed,Object? placeKind = freezed,Object? optionCode = freezed,Object? orderId = freezed,Object? requestType = null,Object? status = null,Object? createdAt = null,Object? acknowledgedBy = freezed,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,userName: null == userName ? _self.userName : userName // ignore: cast_nullable_to_non_nullable
as String,placeId: freezed == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int?,placeName: freezed == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,placeKind: freezed == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind?,optionCode: freezed == optionCode ? _self.optionCode : optionCode // ignore: cast_nullable_to_non_nullable
as String?,orderId: freezed == orderId ? _self.orderId : orderId // ignore: cast_nullable_to_non_nullable
as int?,requestType: null == requestType ? _self.requestType : requestType // ignore: cast_nullable_to_non_nullable
as ServiceRequestType,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as ServiceRequestStatus,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,acknowledgedBy: freezed == acknowledgedBy ? _self.acknowledgedBy : acknowledgedBy // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}
/// Create a copy of ServiceRequest
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get placeName {
    if (_self.placeName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.placeName!, (value) {
    return _then(_self.copyWith(placeName: value));
  });
}
}


/// Adds pattern-matching-related methods to [ServiceRequest].
extension ServiceRequestPatterns on ServiceRequest {
/// A variant of `map` that fallback to returning `orElse`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _ServiceRequest value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _ServiceRequest() when $default != null:
return $default(_that);case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// Callbacks receives the raw object, upcasted.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case final Subclass2 value:
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _ServiceRequest value)  $default,){
final _that = this;
switch (_that) {
case _ServiceRequest():
return $default(_that);case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `map` that fallback to returning `null`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _ServiceRequest value)?  $default,){
final _that = this;
switch (_that) {
case _ServiceRequest() when $default != null:
return $default(_that);case _:
  return null;

}
}
/// A variant of `when` that fallback to an `orElse` callback.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  String userName,  int? placeId,  LocalizedText? placeName,  PlaceKind? placeKind,  String? optionCode,  int? orderId,  ServiceRequestType requestType,  ServiceRequestStatus status,  DateTime createdAt,  String? acknowledgedBy)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _ServiceRequest() when $default != null:
return $default(_that.id,_that.userName,_that.placeId,_that.placeName,_that.placeKind,_that.optionCode,_that.orderId,_that.requestType,_that.status,_that.createdAt,_that.acknowledgedBy);case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// As opposed to `map`, this offers destructuring.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case Subclass2(:final field2):
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  String userName,  int? placeId,  LocalizedText? placeName,  PlaceKind? placeKind,  String? optionCode,  int? orderId,  ServiceRequestType requestType,  ServiceRequestStatus status,  DateTime createdAt,  String? acknowledgedBy)  $default,) {final _that = this;
switch (_that) {
case _ServiceRequest():
return $default(_that.id,_that.userName,_that.placeId,_that.placeName,_that.placeKind,_that.optionCode,_that.orderId,_that.requestType,_that.status,_that.createdAt,_that.acknowledgedBy);case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `when` that fallback to returning `null`
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  String userName,  int? placeId,  LocalizedText? placeName,  PlaceKind? placeKind,  String? optionCode,  int? orderId,  ServiceRequestType requestType,  ServiceRequestStatus status,  DateTime createdAt,  String? acknowledgedBy)?  $default,) {final _that = this;
switch (_that) {
case _ServiceRequest() when $default != null:
return $default(_that.id,_that.userName,_that.placeId,_that.placeName,_that.placeKind,_that.optionCode,_that.orderId,_that.requestType,_that.status,_that.createdAt,_that.acknowledgedBy);case _:
  return null;

}
}

}

/// @nodoc


class _ServiceRequest extends ServiceRequest {
  const _ServiceRequest({required this.id, required this.userName, this.placeId, this.placeName, this.placeKind, this.optionCode, this.orderId, required this.requestType, required this.status, required this.createdAt, this.acknowledgedBy}): super._();
  

@override final  int id;
@override final  String userName;
/// The place the request came from, as the server resolved it
@override final  int? placeId;
@override final  LocalizedText? placeName;
@override final  PlaceKind? placeKind;
/// The rate option a changeOption request asks for
@override final  String? optionCode;
/// The order an arrived request is for, collected from the counter
@override final  int? orderId;
@override final  ServiceRequestType requestType;
@override final  ServiceRequestStatus status;
@override final  DateTime createdAt;
/// Who picked it up, once someone has
@override final  String? acknowledgedBy;

/// Create a copy of ServiceRequest
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$ServiceRequestCopyWith<_ServiceRequest> get copyWith => __$ServiceRequestCopyWithImpl<_ServiceRequest>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _ServiceRequest&&(identical(other.id, id) || other.id == id)&&(identical(other.userName, userName) || other.userName == userName)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.optionCode, optionCode) || other.optionCode == optionCode)&&(identical(other.orderId, orderId) || other.orderId == orderId)&&(identical(other.requestType, requestType) || other.requestType == requestType)&&(identical(other.status, status) || other.status == status)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.acknowledgedBy, acknowledgedBy) || other.acknowledgedBy == acknowledgedBy));
}


@override
int get hashCode => Object.hash(runtimeType,id,userName,placeId,placeName,placeKind,optionCode,orderId,requestType,status,createdAt,acknowledgedBy);

@override
String toString() {
  return 'ServiceRequest(id: $id, userName: $userName, placeId: $placeId, placeName: $placeName, placeKind: $placeKind, optionCode: $optionCode, orderId: $orderId, requestType: $requestType, status: $status, createdAt: $createdAt, acknowledgedBy: $acknowledgedBy)';
}


}

/// @nodoc
abstract mixin class _$ServiceRequestCopyWith<$Res> implements $ServiceRequestCopyWith<$Res> {
  factory _$ServiceRequestCopyWith(_ServiceRequest value, $Res Function(_ServiceRequest) _then) = __$ServiceRequestCopyWithImpl;
@override @useResult
$Res call({
 int id, String userName, int? placeId, LocalizedText? placeName, PlaceKind? placeKind, String? optionCode, int? orderId, ServiceRequestType requestType, ServiceRequestStatus status, DateTime createdAt, String? acknowledgedBy
});


@override $LocalizedTextCopyWith<$Res>? get placeName;

}
/// @nodoc
class __$ServiceRequestCopyWithImpl<$Res>
    implements _$ServiceRequestCopyWith<$Res> {
  __$ServiceRequestCopyWithImpl(this._self, this._then);

  final _ServiceRequest _self;
  final $Res Function(_ServiceRequest) _then;

/// Create a copy of ServiceRequest
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? userName = null,Object? placeId = freezed,Object? placeName = freezed,Object? placeKind = freezed,Object? optionCode = freezed,Object? orderId = freezed,Object? requestType = null,Object? status = null,Object? createdAt = null,Object? acknowledgedBy = freezed,}) {
  return _then(_ServiceRequest(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,userName: null == userName ? _self.userName : userName // ignore: cast_nullable_to_non_nullable
as String,placeId: freezed == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int?,placeName: freezed == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,placeKind: freezed == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind?,optionCode: freezed == optionCode ? _self.optionCode : optionCode // ignore: cast_nullable_to_non_nullable
as String?,orderId: freezed == orderId ? _self.orderId : orderId // ignore: cast_nullable_to_non_nullable
as int?,requestType: null == requestType ? _self.requestType : requestType // ignore: cast_nullable_to_non_nullable
as ServiceRequestType,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as ServiceRequestStatus,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,acknowledgedBy: freezed == acknowledgedBy ? _self.acknowledgedBy : acknowledgedBy // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

/// Create a copy of ServiceRequest
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get placeName {
    if (_self.placeName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.placeName!, (value) {
    return _then(_self.copyWith(placeName: value));
  });
}
}

// dart format on
