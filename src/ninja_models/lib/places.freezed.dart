// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'places.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$Reservation {

 int get id; int get placeId; PlaceKind get placeKind; LocalizedText get placeName; bool get placeIsTimed; String? get customerId; String? get customerName; int? get partySize;/// When the party is expected; null means it was made for now
 DateTime? get forTime; DateTime get createdAt;/// When it lapses unseated; null while it never will (staff-made) or once closed
 DateTime? get expiresAt;/// On a timed place: the customer asked that the till's Confirm also start the clock
 bool get startOnConfirm;/// The rate the customer asked to start at; Confirm starts at it
 String? get requestedOptionCode; LocalizedText? get requestedOptionName; ReservationStatus get status;/// Open, and keeping the place right now: made for now, or its time has come
 bool get isHolding; int? get stayId; int get branchId; DateTime? get seatedAt;
/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$ReservationCopyWith<Reservation> get copyWith => _$ReservationCopyWithImpl<Reservation>(this as Reservation, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Reservation&&(identical(other.id, id) || other.id == id)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.placeIsTimed, placeIsTimed) || other.placeIsTimed == placeIsTimed)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.partySize, partySize) || other.partySize == partySize)&&(identical(other.forTime, forTime) || other.forTime == forTime)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.expiresAt, expiresAt) || other.expiresAt == expiresAt)&&(identical(other.startOnConfirm, startOnConfirm) || other.startOnConfirm == startOnConfirm)&&(identical(other.requestedOptionCode, requestedOptionCode) || other.requestedOptionCode == requestedOptionCode)&&(identical(other.requestedOptionName, requestedOptionName) || other.requestedOptionName == requestedOptionName)&&(identical(other.status, status) || other.status == status)&&(identical(other.isHolding, isHolding) || other.isHolding == isHolding)&&(identical(other.stayId, stayId) || other.stayId == stayId)&&(identical(other.branchId, branchId) || other.branchId == branchId)&&(identical(other.seatedAt, seatedAt) || other.seatedAt == seatedAt));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,placeId,placeKind,placeName,placeIsTimed,customerId,customerName,partySize,forTime,createdAt,expiresAt,startOnConfirm,requestedOptionCode,requestedOptionName,status,isHolding,stayId,branchId,seatedAt]);

@override
String toString() {
  return 'Reservation(id: $id, placeId: $placeId, placeKind: $placeKind, placeName: $placeName, placeIsTimed: $placeIsTimed, customerId: $customerId, customerName: $customerName, partySize: $partySize, forTime: $forTime, createdAt: $createdAt, expiresAt: $expiresAt, startOnConfirm: $startOnConfirm, requestedOptionCode: $requestedOptionCode, requestedOptionName: $requestedOptionName, status: $status, isHolding: $isHolding, stayId: $stayId, branchId: $branchId, seatedAt: $seatedAt)';
}


}

/// @nodoc
abstract mixin class $ReservationCopyWith<$Res>  {
  factory $ReservationCopyWith(Reservation value, $Res Function(Reservation) _then) = _$ReservationCopyWithImpl;
@useResult
$Res call({
 int id, int placeId, PlaceKind placeKind, LocalizedText placeName, bool placeIsTimed, String? customerId, String? customerName, int? partySize, DateTime? forTime, DateTime createdAt, DateTime? expiresAt, bool startOnConfirm, String? requestedOptionCode, LocalizedText? requestedOptionName, ReservationStatus status, bool isHolding, int? stayId, int branchId, DateTime? seatedAt
});


$LocalizedTextCopyWith<$Res> get placeName;$LocalizedTextCopyWith<$Res>? get requestedOptionName;

}
/// @nodoc
class _$ReservationCopyWithImpl<$Res>
    implements $ReservationCopyWith<$Res> {
  _$ReservationCopyWithImpl(this._self, this._then);

  final Reservation _self;
  final $Res Function(Reservation) _then;

/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? placeId = null,Object? placeKind = null,Object? placeName = null,Object? placeIsTimed = null,Object? customerId = freezed,Object? customerName = freezed,Object? partySize = freezed,Object? forTime = freezed,Object? createdAt = null,Object? expiresAt = freezed,Object? startOnConfirm = null,Object? requestedOptionCode = freezed,Object? requestedOptionName = freezed,Object? status = null,Object? isHolding = null,Object? stayId = freezed,Object? branchId = null,Object? seatedAt = freezed,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,placeId: null == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int,placeKind: null == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind,placeName: null == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText,placeIsTimed: null == placeIsTimed ? _self.placeIsTimed : placeIsTimed // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,partySize: freezed == partySize ? _self.partySize : partySize // ignore: cast_nullable_to_non_nullable
as int?,forTime: freezed == forTime ? _self.forTime : forTime // ignore: cast_nullable_to_non_nullable
as DateTime?,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,expiresAt: freezed == expiresAt ? _self.expiresAt : expiresAt // ignore: cast_nullable_to_non_nullable
as DateTime?,startOnConfirm: null == startOnConfirm ? _self.startOnConfirm : startOnConfirm // ignore: cast_nullable_to_non_nullable
as bool,requestedOptionCode: freezed == requestedOptionCode ? _self.requestedOptionCode : requestedOptionCode // ignore: cast_nullable_to_non_nullable
as String?,requestedOptionName: freezed == requestedOptionName ? _self.requestedOptionName : requestedOptionName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as ReservationStatus,isHolding: null == isHolding ? _self.isHolding : isHolding // ignore: cast_nullable_to_non_nullable
as bool,stayId: freezed == stayId ? _self.stayId : stayId // ignore: cast_nullable_to_non_nullable
as int?,branchId: null == branchId ? _self.branchId : branchId // ignore: cast_nullable_to_non_nullable
as int,seatedAt: freezed == seatedAt ? _self.seatedAt : seatedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}
/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get placeName {
  
  return $LocalizedTextCopyWith<$Res>(_self.placeName, (value) {
    return _then(_self.copyWith(placeName: value));
  });
}/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get requestedOptionName {
    if (_self.requestedOptionName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.requestedOptionName!, (value) {
    return _then(_self.copyWith(requestedOptionName: value));
  });
}
}


/// Adds pattern-matching-related methods to [Reservation].
extension ReservationPatterns on Reservation {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Reservation value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Reservation() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Reservation value)  $default,){
final _that = this;
switch (_that) {
case _Reservation():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Reservation value)?  $default,){
final _that = this;
switch (_that) {
case _Reservation() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  int placeId,  PlaceKind placeKind,  LocalizedText placeName,  bool placeIsTimed,  String? customerId,  String? customerName,  int? partySize,  DateTime? forTime,  DateTime createdAt,  DateTime? expiresAt,  bool startOnConfirm,  String? requestedOptionCode,  LocalizedText? requestedOptionName,  ReservationStatus status,  bool isHolding,  int? stayId,  int branchId,  DateTime? seatedAt)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Reservation() when $default != null:
return $default(_that.id,_that.placeId,_that.placeKind,_that.placeName,_that.placeIsTimed,_that.customerId,_that.customerName,_that.partySize,_that.forTime,_that.createdAt,_that.expiresAt,_that.startOnConfirm,_that.requestedOptionCode,_that.requestedOptionName,_that.status,_that.isHolding,_that.stayId,_that.branchId,_that.seatedAt);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  int placeId,  PlaceKind placeKind,  LocalizedText placeName,  bool placeIsTimed,  String? customerId,  String? customerName,  int? partySize,  DateTime? forTime,  DateTime createdAt,  DateTime? expiresAt,  bool startOnConfirm,  String? requestedOptionCode,  LocalizedText? requestedOptionName,  ReservationStatus status,  bool isHolding,  int? stayId,  int branchId,  DateTime? seatedAt)  $default,) {final _that = this;
switch (_that) {
case _Reservation():
return $default(_that.id,_that.placeId,_that.placeKind,_that.placeName,_that.placeIsTimed,_that.customerId,_that.customerName,_that.partySize,_that.forTime,_that.createdAt,_that.expiresAt,_that.startOnConfirm,_that.requestedOptionCode,_that.requestedOptionName,_that.status,_that.isHolding,_that.stayId,_that.branchId,_that.seatedAt);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  int placeId,  PlaceKind placeKind,  LocalizedText placeName,  bool placeIsTimed,  String? customerId,  String? customerName,  int? partySize,  DateTime? forTime,  DateTime createdAt,  DateTime? expiresAt,  bool startOnConfirm,  String? requestedOptionCode,  LocalizedText? requestedOptionName,  ReservationStatus status,  bool isHolding,  int? stayId,  int branchId,  DateTime? seatedAt)?  $default,) {final _that = this;
switch (_that) {
case _Reservation() when $default != null:
return $default(_that.id,_that.placeId,_that.placeKind,_that.placeName,_that.placeIsTimed,_that.customerId,_that.customerName,_that.partySize,_that.forTime,_that.createdAt,_that.expiresAt,_that.startOnConfirm,_that.requestedOptionCode,_that.requestedOptionName,_that.status,_that.isHolding,_that.stayId,_that.branchId,_that.seatedAt);case _:
  return null;

}
}

}

/// @nodoc


class _Reservation extends Reservation {
  const _Reservation({required this.id, required this.placeId, this.placeKind = PlaceKind.room, required this.placeName, this.placeIsTimed = false, this.customerId, this.customerName, this.partySize, this.forTime, required this.createdAt, this.expiresAt, this.startOnConfirm = false, this.requestedOptionCode, this.requestedOptionName, required this.status, this.isHolding = false, this.stayId, this.branchId = 1, this.seatedAt}): super._();
  

@override final  int id;
@override final  int placeId;
@override@JsonKey() final  PlaceKind placeKind;
@override final  LocalizedText placeName;
@override@JsonKey() final  bool placeIsTimed;
@override final  String? customerId;
@override final  String? customerName;
@override final  int? partySize;
/// When the party is expected; null means it was made for now
@override final  DateTime? forTime;
@override final  DateTime createdAt;
/// When it lapses unseated; null while it never will (staff-made) or once closed
@override final  DateTime? expiresAt;
/// On a timed place: the customer asked that the till's Confirm also start the clock
@override@JsonKey() final  bool startOnConfirm;
/// The rate the customer asked to start at; Confirm starts at it
@override final  String? requestedOptionCode;
@override final  LocalizedText? requestedOptionName;
@override final  ReservationStatus status;
/// Open, and keeping the place right now: made for now, or its time has come
@override@JsonKey() final  bool isHolding;
@override final  int? stayId;
@override@JsonKey() final  int branchId;
@override final  DateTime? seatedAt;

/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$ReservationCopyWith<_Reservation> get copyWith => __$ReservationCopyWithImpl<_Reservation>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _Reservation&&(identical(other.id, id) || other.id == id)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.placeIsTimed, placeIsTimed) || other.placeIsTimed == placeIsTimed)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.partySize, partySize) || other.partySize == partySize)&&(identical(other.forTime, forTime) || other.forTime == forTime)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.expiresAt, expiresAt) || other.expiresAt == expiresAt)&&(identical(other.startOnConfirm, startOnConfirm) || other.startOnConfirm == startOnConfirm)&&(identical(other.requestedOptionCode, requestedOptionCode) || other.requestedOptionCode == requestedOptionCode)&&(identical(other.requestedOptionName, requestedOptionName) || other.requestedOptionName == requestedOptionName)&&(identical(other.status, status) || other.status == status)&&(identical(other.isHolding, isHolding) || other.isHolding == isHolding)&&(identical(other.stayId, stayId) || other.stayId == stayId)&&(identical(other.branchId, branchId) || other.branchId == branchId)&&(identical(other.seatedAt, seatedAt) || other.seatedAt == seatedAt));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,placeId,placeKind,placeName,placeIsTimed,customerId,customerName,partySize,forTime,createdAt,expiresAt,startOnConfirm,requestedOptionCode,requestedOptionName,status,isHolding,stayId,branchId,seatedAt]);

@override
String toString() {
  return 'Reservation(id: $id, placeId: $placeId, placeKind: $placeKind, placeName: $placeName, placeIsTimed: $placeIsTimed, customerId: $customerId, customerName: $customerName, partySize: $partySize, forTime: $forTime, createdAt: $createdAt, expiresAt: $expiresAt, startOnConfirm: $startOnConfirm, requestedOptionCode: $requestedOptionCode, requestedOptionName: $requestedOptionName, status: $status, isHolding: $isHolding, stayId: $stayId, branchId: $branchId, seatedAt: $seatedAt)';
}


}

/// @nodoc
abstract mixin class _$ReservationCopyWith<$Res> implements $ReservationCopyWith<$Res> {
  factory _$ReservationCopyWith(_Reservation value, $Res Function(_Reservation) _then) = __$ReservationCopyWithImpl;
@override @useResult
$Res call({
 int id, int placeId, PlaceKind placeKind, LocalizedText placeName, bool placeIsTimed, String? customerId, String? customerName, int? partySize, DateTime? forTime, DateTime createdAt, DateTime? expiresAt, bool startOnConfirm, String? requestedOptionCode, LocalizedText? requestedOptionName, ReservationStatus status, bool isHolding, int? stayId, int branchId, DateTime? seatedAt
});


@override $LocalizedTextCopyWith<$Res> get placeName;@override $LocalizedTextCopyWith<$Res>? get requestedOptionName;

}
/// @nodoc
class __$ReservationCopyWithImpl<$Res>
    implements _$ReservationCopyWith<$Res> {
  __$ReservationCopyWithImpl(this._self, this._then);

  final _Reservation _self;
  final $Res Function(_Reservation) _then;

/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? placeId = null,Object? placeKind = null,Object? placeName = null,Object? placeIsTimed = null,Object? customerId = freezed,Object? customerName = freezed,Object? partySize = freezed,Object? forTime = freezed,Object? createdAt = null,Object? expiresAt = freezed,Object? startOnConfirm = null,Object? requestedOptionCode = freezed,Object? requestedOptionName = freezed,Object? status = null,Object? isHolding = null,Object? stayId = freezed,Object? branchId = null,Object? seatedAt = freezed,}) {
  return _then(_Reservation(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,placeId: null == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int,placeKind: null == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind,placeName: null == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText,placeIsTimed: null == placeIsTimed ? _self.placeIsTimed : placeIsTimed // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,partySize: freezed == partySize ? _self.partySize : partySize // ignore: cast_nullable_to_non_nullable
as int?,forTime: freezed == forTime ? _self.forTime : forTime // ignore: cast_nullable_to_non_nullable
as DateTime?,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,expiresAt: freezed == expiresAt ? _self.expiresAt : expiresAt // ignore: cast_nullable_to_non_nullable
as DateTime?,startOnConfirm: null == startOnConfirm ? _self.startOnConfirm : startOnConfirm // ignore: cast_nullable_to_non_nullable
as bool,requestedOptionCode: freezed == requestedOptionCode ? _self.requestedOptionCode : requestedOptionCode // ignore: cast_nullable_to_non_nullable
as String?,requestedOptionName: freezed == requestedOptionName ? _self.requestedOptionName : requestedOptionName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as ReservationStatus,isHolding: null == isHolding ? _self.isHolding : isHolding // ignore: cast_nullable_to_non_nullable
as bool,stayId: freezed == stayId ? _self.stayId : stayId // ignore: cast_nullable_to_non_nullable
as int?,branchId: null == branchId ? _self.branchId : branchId // ignore: cast_nullable_to_non_nullable
as int,seatedAt: freezed == seatedAt ? _self.seatedAt : seatedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}

/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get placeName {
  
  return $LocalizedTextCopyWith<$Res>(_self.placeName, (value) {
    return _then(_self.copyWith(placeName: value));
  });
}/// Create a copy of Reservation
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get requestedOptionName {
    if (_self.requestedOptionName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.requestedOptionName!, (value) {
    return _then(_self.copyWith(requestedOptionName: value));
  });
}
}

/// @nodoc
mixin _$SeatedParty {

 int get reservationId; String? get customerName; int? get partySize; DateTime? get seatedAt;
/// Create a copy of SeatedParty
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SeatedPartyCopyWith<SeatedParty> get copyWith => _$SeatedPartyCopyWithImpl<SeatedParty>(this as SeatedParty, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SeatedParty&&(identical(other.reservationId, reservationId) || other.reservationId == reservationId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.partySize, partySize) || other.partySize == partySize)&&(identical(other.seatedAt, seatedAt) || other.seatedAt == seatedAt));
}


@override
int get hashCode => Object.hash(runtimeType,reservationId,customerName,partySize,seatedAt);

@override
String toString() {
  return 'SeatedParty(reservationId: $reservationId, customerName: $customerName, partySize: $partySize, seatedAt: $seatedAt)';
}


}

/// @nodoc
abstract mixin class $SeatedPartyCopyWith<$Res>  {
  factory $SeatedPartyCopyWith(SeatedParty value, $Res Function(SeatedParty) _then) = _$SeatedPartyCopyWithImpl;
@useResult
$Res call({
 int reservationId, String? customerName, int? partySize, DateTime? seatedAt
});




}
/// @nodoc
class _$SeatedPartyCopyWithImpl<$Res>
    implements $SeatedPartyCopyWith<$Res> {
  _$SeatedPartyCopyWithImpl(this._self, this._then);

  final SeatedParty _self;
  final $Res Function(SeatedParty) _then;

/// Create a copy of SeatedParty
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? reservationId = null,Object? customerName = freezed,Object? partySize = freezed,Object? seatedAt = freezed,}) {
  return _then(_self.copyWith(
reservationId: null == reservationId ? _self.reservationId : reservationId // ignore: cast_nullable_to_non_nullable
as int,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,partySize: freezed == partySize ? _self.partySize : partySize // ignore: cast_nullable_to_non_nullable
as int?,seatedAt: freezed == seatedAt ? _self.seatedAt : seatedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}

}


/// Adds pattern-matching-related methods to [SeatedParty].
extension SeatedPartyPatterns on SeatedParty {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SeatedParty value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SeatedParty() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SeatedParty value)  $default,){
final _that = this;
switch (_that) {
case _SeatedParty():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SeatedParty value)?  $default,){
final _that = this;
switch (_that) {
case _SeatedParty() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int reservationId,  String? customerName,  int? partySize,  DateTime? seatedAt)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SeatedParty() when $default != null:
return $default(_that.reservationId,_that.customerName,_that.partySize,_that.seatedAt);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int reservationId,  String? customerName,  int? partySize,  DateTime? seatedAt)  $default,) {final _that = this;
switch (_that) {
case _SeatedParty():
return $default(_that.reservationId,_that.customerName,_that.partySize,_that.seatedAt);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int reservationId,  String? customerName,  int? partySize,  DateTime? seatedAt)?  $default,) {final _that = this;
switch (_that) {
case _SeatedParty() when $default != null:
return $default(_that.reservationId,_that.customerName,_that.partySize,_that.seatedAt);case _:
  return null;

}
}

}

/// @nodoc


class _SeatedParty extends SeatedParty {
  const _SeatedParty({required this.reservationId, this.customerName, this.partySize, this.seatedAt}): super._();
  

@override final  int reservationId;
@override final  String? customerName;
@override final  int? partySize;
@override final  DateTime? seatedAt;

/// Create a copy of SeatedParty
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SeatedPartyCopyWith<_SeatedParty> get copyWith => __$SeatedPartyCopyWithImpl<_SeatedParty>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _SeatedParty&&(identical(other.reservationId, reservationId) || other.reservationId == reservationId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.partySize, partySize) || other.partySize == partySize)&&(identical(other.seatedAt, seatedAt) || other.seatedAt == seatedAt));
}


@override
int get hashCode => Object.hash(runtimeType,reservationId,customerName,partySize,seatedAt);

@override
String toString() {
  return 'SeatedParty(reservationId: $reservationId, customerName: $customerName, partySize: $partySize, seatedAt: $seatedAt)';
}


}

/// @nodoc
abstract mixin class _$SeatedPartyCopyWith<$Res> implements $SeatedPartyCopyWith<$Res> {
  factory _$SeatedPartyCopyWith(_SeatedParty value, $Res Function(_SeatedParty) _then) = __$SeatedPartyCopyWithImpl;
@override @useResult
$Res call({
 int reservationId, String? customerName, int? partySize, DateTime? seatedAt
});




}
/// @nodoc
class __$SeatedPartyCopyWithImpl<$Res>
    implements _$SeatedPartyCopyWith<$Res> {
  __$SeatedPartyCopyWithImpl(this._self, this._then);

  final _SeatedParty _self;
  final $Res Function(_SeatedParty) _then;

/// Create a copy of SeatedParty
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? reservationId = null,Object? customerName = freezed,Object? partySize = freezed,Object? seatedAt = freezed,}) {
  return _then(_SeatedParty(
reservationId: null == reservationId ? _self.reservationId : reservationId // ignore: cast_nullable_to_non_nullable
as int,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,partySize: freezed == partySize ? _self.partySize : partySize // ignore: cast_nullable_to_non_nullable
as int?,seatedAt: freezed == seatedAt ? _self.seatedAt : seatedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}


}

/// @nodoc
mixin _$Place {

 int get id; PlaceKind get kind; LocalizedText get name; LocalizedText? get description; PlaceStatus get status; bool get isActive; List<RateOption> get options; int get roundingMinutes;/// The server's word on whether the place has a clock; read from the rates when it is not given
 bool? get timed;/// A customer may book it (the owner opened it to reservations)
 bool get reservable; bool get canReserve; bool get takesControllerRequests;/// The party seated here on their reservation, at a plain table
 SeatedParty? get seatedReservation;
/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$PlaceCopyWith<Place> get copyWith => _$PlaceCopyWithImpl<Place>(this as Place, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Place&&(identical(other.id, id) || other.id == id)&&(identical(other.kind, kind) || other.kind == kind)&&(identical(other.name, name) || other.name == name)&&(identical(other.description, description) || other.description == description)&&(identical(other.status, status) || other.status == status)&&(identical(other.isActive, isActive) || other.isActive == isActive)&&const DeepCollectionEquality().equals(other.options, options)&&(identical(other.roundingMinutes, roundingMinutes) || other.roundingMinutes == roundingMinutes)&&(identical(other.timed, timed) || other.timed == timed)&&(identical(other.reservable, reservable) || other.reservable == reservable)&&(identical(other.canReserve, canReserve) || other.canReserve == canReserve)&&(identical(other.takesControllerRequests, takesControllerRequests) || other.takesControllerRequests == takesControllerRequests)&&(identical(other.seatedReservation, seatedReservation) || other.seatedReservation == seatedReservation));
}


@override
int get hashCode => Object.hash(runtimeType,id,kind,name,description,status,isActive,const DeepCollectionEquality().hash(options),roundingMinutes,timed,reservable,canReserve,takesControllerRequests,seatedReservation);

@override
String toString() {
  return 'Place(id: $id, kind: $kind, name: $name, description: $description, status: $status, isActive: $isActive, options: $options, roundingMinutes: $roundingMinutes, timed: $timed, reservable: $reservable, canReserve: $canReserve, takesControllerRequests: $takesControllerRequests, seatedReservation: $seatedReservation)';
}


}

/// @nodoc
abstract mixin class $PlaceCopyWith<$Res>  {
  factory $PlaceCopyWith(Place value, $Res Function(Place) _then) = _$PlaceCopyWithImpl;
@useResult
$Res call({
 int id, PlaceKind kind, LocalizedText name, LocalizedText? description, PlaceStatus status, bool isActive, List<RateOption> options, int roundingMinutes, bool? timed, bool reservable, bool canReserve, bool takesControllerRequests, SeatedParty? seatedReservation
});


$LocalizedTextCopyWith<$Res> get name;$LocalizedTextCopyWith<$Res>? get description;$SeatedPartyCopyWith<$Res>? get seatedReservation;

}
/// @nodoc
class _$PlaceCopyWithImpl<$Res>
    implements $PlaceCopyWith<$Res> {
  _$PlaceCopyWithImpl(this._self, this._then);

  final Place _self;
  final $Res Function(Place) _then;

/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? kind = null,Object? name = null,Object? description = freezed,Object? status = null,Object? isActive = null,Object? options = null,Object? roundingMinutes = null,Object? timed = freezed,Object? reservable = null,Object? canReserve = null,Object? takesControllerRequests = null,Object? seatedReservation = freezed,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,kind: null == kind ? _self.kind : kind // ignore: cast_nullable_to_non_nullable
as PlaceKind,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,description: freezed == description ? _self.description : description // ignore: cast_nullable_to_non_nullable
as LocalizedText?,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as PlaceStatus,isActive: null == isActive ? _self.isActive : isActive // ignore: cast_nullable_to_non_nullable
as bool,options: null == options ? _self.options : options // ignore: cast_nullable_to_non_nullable
as List<RateOption>,roundingMinutes: null == roundingMinutes ? _self.roundingMinutes : roundingMinutes // ignore: cast_nullable_to_non_nullable
as int,timed: freezed == timed ? _self.timed : timed // ignore: cast_nullable_to_non_nullable
as bool?,reservable: null == reservable ? _self.reservable : reservable // ignore: cast_nullable_to_non_nullable
as bool,canReserve: null == canReserve ? _self.canReserve : canReserve // ignore: cast_nullable_to_non_nullable
as bool,takesControllerRequests: null == takesControllerRequests ? _self.takesControllerRequests : takesControllerRequests // ignore: cast_nullable_to_non_nullable
as bool,seatedReservation: freezed == seatedReservation ? _self.seatedReservation : seatedReservation // ignore: cast_nullable_to_non_nullable
as SeatedParty?,
  ));
}
/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get description {
    if (_self.description == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.description!, (value) {
    return _then(_self.copyWith(description: value));
  });
}/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SeatedPartyCopyWith<$Res>? get seatedReservation {
    if (_self.seatedReservation == null) {
    return null;
  }

  return $SeatedPartyCopyWith<$Res>(_self.seatedReservation!, (value) {
    return _then(_self.copyWith(seatedReservation: value));
  });
}
}


/// Adds pattern-matching-related methods to [Place].
extension PlacePatterns on Place {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Place value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Place() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Place value)  $default,){
final _that = this;
switch (_that) {
case _Place():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Place value)?  $default,){
final _that = this;
switch (_that) {
case _Place() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  PlaceKind kind,  LocalizedText name,  LocalizedText? description,  PlaceStatus status,  bool isActive,  List<RateOption> options,  int roundingMinutes,  bool? timed,  bool reservable,  bool canReserve,  bool takesControllerRequests,  SeatedParty? seatedReservation)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Place() when $default != null:
return $default(_that.id,_that.kind,_that.name,_that.description,_that.status,_that.isActive,_that.options,_that.roundingMinutes,_that.timed,_that.reservable,_that.canReserve,_that.takesControllerRequests,_that.seatedReservation);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  PlaceKind kind,  LocalizedText name,  LocalizedText? description,  PlaceStatus status,  bool isActive,  List<RateOption> options,  int roundingMinutes,  bool? timed,  bool reservable,  bool canReserve,  bool takesControllerRequests,  SeatedParty? seatedReservation)  $default,) {final _that = this;
switch (_that) {
case _Place():
return $default(_that.id,_that.kind,_that.name,_that.description,_that.status,_that.isActive,_that.options,_that.roundingMinutes,_that.timed,_that.reservable,_that.canReserve,_that.takesControllerRequests,_that.seatedReservation);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  PlaceKind kind,  LocalizedText name,  LocalizedText? description,  PlaceStatus status,  bool isActive,  List<RateOption> options,  int roundingMinutes,  bool? timed,  bool reservable,  bool canReserve,  bool takesControllerRequests,  SeatedParty? seatedReservation)?  $default,) {final _that = this;
switch (_that) {
case _Place() when $default != null:
return $default(_that.id,_that.kind,_that.name,_that.description,_that.status,_that.isActive,_that.options,_that.roundingMinutes,_that.timed,_that.reservable,_that.canReserve,_that.takesControllerRequests,_that.seatedReservation);case _:
  return null;

}
}

}

/// @nodoc


class _Place extends Place {
  const _Place({required this.id, this.kind = PlaceKind.room, required this.name, this.description, required this.status, this.isActive = true, final  List<RateOption> options = const [], this.roundingMinutes = 15, this.timed, this.reservable = false, this.canReserve = true, this.takesControllerRequests = true, this.seatedReservation}): _options = options,super._();
  

@override final  int id;
@override@JsonKey() final  PlaceKind kind;
@override final  LocalizedText name;
@override final  LocalizedText? description;
@override final  PlaceStatus status;
@override@JsonKey() final  bool isActive;
 final  List<RateOption> _options;
@override@JsonKey() List<RateOption> get options {
  if (_options is EqualUnmodifiableListView) return _options;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_options);
}

@override@JsonKey() final  int roundingMinutes;
/// The server's word on whether the place has a clock; read from the rates when it is not given
@override final  bool? timed;
/// A customer may book it (the owner opened it to reservations)
@override@JsonKey() final  bool reservable;
@override@JsonKey() final  bool canReserve;
@override@JsonKey() final  bool takesControllerRequests;
/// The party seated here on their reservation, at a plain table
@override final  SeatedParty? seatedReservation;

/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$PlaceCopyWith<_Place> get copyWith => __$PlaceCopyWithImpl<_Place>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _Place&&(identical(other.id, id) || other.id == id)&&(identical(other.kind, kind) || other.kind == kind)&&(identical(other.name, name) || other.name == name)&&(identical(other.description, description) || other.description == description)&&(identical(other.status, status) || other.status == status)&&(identical(other.isActive, isActive) || other.isActive == isActive)&&const DeepCollectionEquality().equals(other._options, _options)&&(identical(other.roundingMinutes, roundingMinutes) || other.roundingMinutes == roundingMinutes)&&(identical(other.timed, timed) || other.timed == timed)&&(identical(other.reservable, reservable) || other.reservable == reservable)&&(identical(other.canReserve, canReserve) || other.canReserve == canReserve)&&(identical(other.takesControllerRequests, takesControllerRequests) || other.takesControllerRequests == takesControllerRequests)&&(identical(other.seatedReservation, seatedReservation) || other.seatedReservation == seatedReservation));
}


@override
int get hashCode => Object.hash(runtimeType,id,kind,name,description,status,isActive,const DeepCollectionEquality().hash(_options),roundingMinutes,timed,reservable,canReserve,takesControllerRequests,seatedReservation);

@override
String toString() {
  return 'Place(id: $id, kind: $kind, name: $name, description: $description, status: $status, isActive: $isActive, options: $options, roundingMinutes: $roundingMinutes, timed: $timed, reservable: $reservable, canReserve: $canReserve, takesControllerRequests: $takesControllerRequests, seatedReservation: $seatedReservation)';
}


}

/// @nodoc
abstract mixin class _$PlaceCopyWith<$Res> implements $PlaceCopyWith<$Res> {
  factory _$PlaceCopyWith(_Place value, $Res Function(_Place) _then) = __$PlaceCopyWithImpl;
@override @useResult
$Res call({
 int id, PlaceKind kind, LocalizedText name, LocalizedText? description, PlaceStatus status, bool isActive, List<RateOption> options, int roundingMinutes, bool? timed, bool reservable, bool canReserve, bool takesControllerRequests, SeatedParty? seatedReservation
});


@override $LocalizedTextCopyWith<$Res> get name;@override $LocalizedTextCopyWith<$Res>? get description;@override $SeatedPartyCopyWith<$Res>? get seatedReservation;

}
/// @nodoc
class __$PlaceCopyWithImpl<$Res>
    implements _$PlaceCopyWith<$Res> {
  __$PlaceCopyWithImpl(this._self, this._then);

  final _Place _self;
  final $Res Function(_Place) _then;

/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? kind = null,Object? name = null,Object? description = freezed,Object? status = null,Object? isActive = null,Object? options = null,Object? roundingMinutes = null,Object? timed = freezed,Object? reservable = null,Object? canReserve = null,Object? takesControllerRequests = null,Object? seatedReservation = freezed,}) {
  return _then(_Place(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,kind: null == kind ? _self.kind : kind // ignore: cast_nullable_to_non_nullable
as PlaceKind,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,description: freezed == description ? _self.description : description // ignore: cast_nullable_to_non_nullable
as LocalizedText?,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as PlaceStatus,isActive: null == isActive ? _self.isActive : isActive // ignore: cast_nullable_to_non_nullable
as bool,options: null == options ? _self._options : options // ignore: cast_nullable_to_non_nullable
as List<RateOption>,roundingMinutes: null == roundingMinutes ? _self.roundingMinutes : roundingMinutes // ignore: cast_nullable_to_non_nullable
as int,timed: freezed == timed ? _self.timed : timed // ignore: cast_nullable_to_non_nullable
as bool?,reservable: null == reservable ? _self.reservable : reservable // ignore: cast_nullable_to_non_nullable
as bool,canReserve: null == canReserve ? _self.canReserve : canReserve // ignore: cast_nullable_to_non_nullable
as bool,takesControllerRequests: null == takesControllerRequests ? _self.takesControllerRequests : takesControllerRequests // ignore: cast_nullable_to_non_nullable
as bool,seatedReservation: freezed == seatedReservation ? _self.seatedReservation : seatedReservation // ignore: cast_nullable_to_non_nullable
as SeatedParty?,
  ));
}

/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get description {
    if (_self.description == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.description!, (value) {
    return _then(_self.copyWith(description: value));
  });
}/// Create a copy of Place
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SeatedPartyCopyWith<$Res>? get seatedReservation {
    if (_self.seatedReservation == null) {
    return null;
  }

  return $SeatedPartyCopyWith<$Res>(_self.seatedReservation!, (value) {
    return _then(_self.copyWith(seatedReservation: value));
  });
}
}

// dart format on
