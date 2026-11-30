// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'deliveries.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$OrderDelivery {

/// The pin; null for an address the till took over the phone without one, which the rider finds
/// by its words
 double? get latitude; double? get longitude; String get address; String? get building; String? get floor; String? get apartment; String? get directions; String get phone; double get fee;/// Straight-line from the branch; null without a pin
 int? get distanceMeters; DeliveryStage get stage; String? get riderUserId; String? get riderName; DateTime? get outAt; DateTime? get deliveredAt;/// Why the rider could not hand it over (a code: NoAnswer, Refused, WrongAddress, Other)
 String? get failureReason;/// The till took the rider's cash, which settled the bill
 DateTime? get cashHandedInAt;/// What the till counted in from the rider for it
 double? get cashCollected;/// The courier company that has it instead of a rider; null while a rider has it, or nobody
 int? get courierProviderId; String? get courierProvider;/// Who the company sent, when it said
 String? get courierName; String? get courierPhone;/// What the company charges the business for it
 double? get courierFee;/// What the courier collected, once said: the company owes it, nothing is taken in at the till
 double? get courierCollected;/// A connected company's id for the job: set, its own system has it and says who it sends
 String? get courierJobId;/// Where the company lets the courier be followed, when it gave one
 String? get courierTrackingUrl;/// The branch's named area it was priced by ("Maadi Degla"), as it was called when the order was placed
 LocalizedText? get zoneName;/// About how many minutes that area takes, when the owner said
 int? get etaMinutes;/// Where the pin came from
 PinSource get pinSource;/// The customer said they are coming down to meet the rider
 bool get customerComing;
/// Create a copy of OrderDelivery
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderDeliveryCopyWith<OrderDelivery> get copyWith => _$OrderDeliveryCopyWithImpl<OrderDelivery>(this as OrderDelivery, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderDelivery&&(identical(other.latitude, latitude) || other.latitude == latitude)&&(identical(other.longitude, longitude) || other.longitude == longitude)&&(identical(other.address, address) || other.address == address)&&(identical(other.building, building) || other.building == building)&&(identical(other.floor, floor) || other.floor == floor)&&(identical(other.apartment, apartment) || other.apartment == apartment)&&(identical(other.directions, directions) || other.directions == directions)&&(identical(other.phone, phone) || other.phone == phone)&&(identical(other.fee, fee) || other.fee == fee)&&(identical(other.distanceMeters, distanceMeters) || other.distanceMeters == distanceMeters)&&(identical(other.stage, stage) || other.stage == stage)&&(identical(other.riderUserId, riderUserId) || other.riderUserId == riderUserId)&&(identical(other.riderName, riderName) || other.riderName == riderName)&&(identical(other.outAt, outAt) || other.outAt == outAt)&&(identical(other.deliveredAt, deliveredAt) || other.deliveredAt == deliveredAt)&&(identical(other.failureReason, failureReason) || other.failureReason == failureReason)&&(identical(other.cashHandedInAt, cashHandedInAt) || other.cashHandedInAt == cashHandedInAt)&&(identical(other.cashCollected, cashCollected) || other.cashCollected == cashCollected)&&(identical(other.courierProviderId, courierProviderId) || other.courierProviderId == courierProviderId)&&(identical(other.courierProvider, courierProvider) || other.courierProvider == courierProvider)&&(identical(other.courierName, courierName) || other.courierName == courierName)&&(identical(other.courierPhone, courierPhone) || other.courierPhone == courierPhone)&&(identical(other.courierFee, courierFee) || other.courierFee == courierFee)&&(identical(other.courierCollected, courierCollected) || other.courierCollected == courierCollected)&&(identical(other.courierJobId, courierJobId) || other.courierJobId == courierJobId)&&(identical(other.courierTrackingUrl, courierTrackingUrl) || other.courierTrackingUrl == courierTrackingUrl)&&(identical(other.zoneName, zoneName) || other.zoneName == zoneName)&&(identical(other.etaMinutes, etaMinutes) || other.etaMinutes == etaMinutes)&&(identical(other.pinSource, pinSource) || other.pinSource == pinSource)&&(identical(other.customerComing, customerComing) || other.customerComing == customerComing));
}


@override
int get hashCode => Object.hashAll([runtimeType,latitude,longitude,address,building,floor,apartment,directions,phone,fee,distanceMeters,stage,riderUserId,riderName,outAt,deliveredAt,failureReason,cashHandedInAt,cashCollected,courierProviderId,courierProvider,courierName,courierPhone,courierFee,courierCollected,courierJobId,courierTrackingUrl,zoneName,etaMinutes,pinSource,customerComing]);

@override
String toString() {
  return 'OrderDelivery(latitude: $latitude, longitude: $longitude, address: $address, building: $building, floor: $floor, apartment: $apartment, directions: $directions, phone: $phone, fee: $fee, distanceMeters: $distanceMeters, stage: $stage, riderUserId: $riderUserId, riderName: $riderName, outAt: $outAt, deliveredAt: $deliveredAt, failureReason: $failureReason, cashHandedInAt: $cashHandedInAt, cashCollected: $cashCollected, courierProviderId: $courierProviderId, courierProvider: $courierProvider, courierName: $courierName, courierPhone: $courierPhone, courierFee: $courierFee, courierCollected: $courierCollected, courierJobId: $courierJobId, courierTrackingUrl: $courierTrackingUrl, zoneName: $zoneName, etaMinutes: $etaMinutes, pinSource: $pinSource, customerComing: $customerComing)';
}


}

/// @nodoc
abstract mixin class $OrderDeliveryCopyWith<$Res>  {
  factory $OrderDeliveryCopyWith(OrderDelivery value, $Res Function(OrderDelivery) _then) = _$OrderDeliveryCopyWithImpl;
@useResult
$Res call({
 double? latitude, double? longitude, String address, String? building, String? floor, String? apartment, String? directions, String phone, double fee, int? distanceMeters, DeliveryStage stage, String? riderUserId, String? riderName, DateTime? outAt, DateTime? deliveredAt, String? failureReason, DateTime? cashHandedInAt, double? cashCollected, int? courierProviderId, String? courierProvider, String? courierName, String? courierPhone, double? courierFee, double? courierCollected, String? courierJobId, String? courierTrackingUrl, LocalizedText? zoneName, int? etaMinutes, PinSource pinSource, bool customerComing
});


$LocalizedTextCopyWith<$Res>? get zoneName;

}
/// @nodoc
class _$OrderDeliveryCopyWithImpl<$Res>
    implements $OrderDeliveryCopyWith<$Res> {
  _$OrderDeliveryCopyWithImpl(this._self, this._then);

  final OrderDelivery _self;
  final $Res Function(OrderDelivery) _then;

/// Create a copy of OrderDelivery
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? latitude = freezed,Object? longitude = freezed,Object? address = null,Object? building = freezed,Object? floor = freezed,Object? apartment = freezed,Object? directions = freezed,Object? phone = null,Object? fee = null,Object? distanceMeters = freezed,Object? stage = null,Object? riderUserId = freezed,Object? riderName = freezed,Object? outAt = freezed,Object? deliveredAt = freezed,Object? failureReason = freezed,Object? cashHandedInAt = freezed,Object? cashCollected = freezed,Object? courierProviderId = freezed,Object? courierProvider = freezed,Object? courierName = freezed,Object? courierPhone = freezed,Object? courierFee = freezed,Object? courierCollected = freezed,Object? courierJobId = freezed,Object? courierTrackingUrl = freezed,Object? zoneName = freezed,Object? etaMinutes = freezed,Object? pinSource = null,Object? customerComing = null,}) {
  return _then(_self.copyWith(
latitude: freezed == latitude ? _self.latitude : latitude // ignore: cast_nullable_to_non_nullable
as double?,longitude: freezed == longitude ? _self.longitude : longitude // ignore: cast_nullable_to_non_nullable
as double?,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,building: freezed == building ? _self.building : building // ignore: cast_nullable_to_non_nullable
as String?,floor: freezed == floor ? _self.floor : floor // ignore: cast_nullable_to_non_nullable
as String?,apartment: freezed == apartment ? _self.apartment : apartment // ignore: cast_nullable_to_non_nullable
as String?,directions: freezed == directions ? _self.directions : directions // ignore: cast_nullable_to_non_nullable
as String?,phone: null == phone ? _self.phone : phone // ignore: cast_nullable_to_non_nullable
as String,fee: null == fee ? _self.fee : fee // ignore: cast_nullable_to_non_nullable
as double,distanceMeters: freezed == distanceMeters ? _self.distanceMeters : distanceMeters // ignore: cast_nullable_to_non_nullable
as int?,stage: null == stage ? _self.stage : stage // ignore: cast_nullable_to_non_nullable
as DeliveryStage,riderUserId: freezed == riderUserId ? _self.riderUserId : riderUserId // ignore: cast_nullable_to_non_nullable
as String?,riderName: freezed == riderName ? _self.riderName : riderName // ignore: cast_nullable_to_non_nullable
as String?,outAt: freezed == outAt ? _self.outAt : outAt // ignore: cast_nullable_to_non_nullable
as DateTime?,deliveredAt: freezed == deliveredAt ? _self.deliveredAt : deliveredAt // ignore: cast_nullable_to_non_nullable
as DateTime?,failureReason: freezed == failureReason ? _self.failureReason : failureReason // ignore: cast_nullable_to_non_nullable
as String?,cashHandedInAt: freezed == cashHandedInAt ? _self.cashHandedInAt : cashHandedInAt // ignore: cast_nullable_to_non_nullable
as DateTime?,cashCollected: freezed == cashCollected ? _self.cashCollected : cashCollected // ignore: cast_nullable_to_non_nullable
as double?,courierProviderId: freezed == courierProviderId ? _self.courierProviderId : courierProviderId // ignore: cast_nullable_to_non_nullable
as int?,courierProvider: freezed == courierProvider ? _self.courierProvider : courierProvider // ignore: cast_nullable_to_non_nullable
as String?,courierName: freezed == courierName ? _self.courierName : courierName // ignore: cast_nullable_to_non_nullable
as String?,courierPhone: freezed == courierPhone ? _self.courierPhone : courierPhone // ignore: cast_nullable_to_non_nullable
as String?,courierFee: freezed == courierFee ? _self.courierFee : courierFee // ignore: cast_nullable_to_non_nullable
as double?,courierCollected: freezed == courierCollected ? _self.courierCollected : courierCollected // ignore: cast_nullable_to_non_nullable
as double?,courierJobId: freezed == courierJobId ? _self.courierJobId : courierJobId // ignore: cast_nullable_to_non_nullable
as String?,courierTrackingUrl: freezed == courierTrackingUrl ? _self.courierTrackingUrl : courierTrackingUrl // ignore: cast_nullable_to_non_nullable
as String?,zoneName: freezed == zoneName ? _self.zoneName : zoneName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,etaMinutes: freezed == etaMinutes ? _self.etaMinutes : etaMinutes // ignore: cast_nullable_to_non_nullable
as int?,pinSource: null == pinSource ? _self.pinSource : pinSource // ignore: cast_nullable_to_non_nullable
as PinSource,customerComing: null == customerComing ? _self.customerComing : customerComing // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}
/// Create a copy of OrderDelivery
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get zoneName {
    if (_self.zoneName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.zoneName!, (value) {
    return _then(_self.copyWith(zoneName: value));
  });
}
}


/// Adds pattern-matching-related methods to [OrderDelivery].
extension OrderDeliveryPatterns on OrderDelivery {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderDelivery value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderDelivery() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderDelivery value)  $default,){
final _that = this;
switch (_that) {
case _OrderDelivery():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderDelivery value)?  $default,){
final _that = this;
switch (_that) {
case _OrderDelivery() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( double? latitude,  double? longitude,  String address,  String? building,  String? floor,  String? apartment,  String? directions,  String phone,  double fee,  int? distanceMeters,  DeliveryStage stage,  String? riderUserId,  String? riderName,  DateTime? outAt,  DateTime? deliveredAt,  String? failureReason,  DateTime? cashHandedInAt,  double? cashCollected,  int? courierProviderId,  String? courierProvider,  String? courierName,  String? courierPhone,  double? courierFee,  double? courierCollected,  String? courierJobId,  String? courierTrackingUrl,  LocalizedText? zoneName,  int? etaMinutes,  PinSource pinSource,  bool customerComing)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderDelivery() when $default != null:
return $default(_that.latitude,_that.longitude,_that.address,_that.building,_that.floor,_that.apartment,_that.directions,_that.phone,_that.fee,_that.distanceMeters,_that.stage,_that.riderUserId,_that.riderName,_that.outAt,_that.deliveredAt,_that.failureReason,_that.cashHandedInAt,_that.cashCollected,_that.courierProviderId,_that.courierProvider,_that.courierName,_that.courierPhone,_that.courierFee,_that.courierCollected,_that.courierJobId,_that.courierTrackingUrl,_that.zoneName,_that.etaMinutes,_that.pinSource,_that.customerComing);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( double? latitude,  double? longitude,  String address,  String? building,  String? floor,  String? apartment,  String? directions,  String phone,  double fee,  int? distanceMeters,  DeliveryStage stage,  String? riderUserId,  String? riderName,  DateTime? outAt,  DateTime? deliveredAt,  String? failureReason,  DateTime? cashHandedInAt,  double? cashCollected,  int? courierProviderId,  String? courierProvider,  String? courierName,  String? courierPhone,  double? courierFee,  double? courierCollected,  String? courierJobId,  String? courierTrackingUrl,  LocalizedText? zoneName,  int? etaMinutes,  PinSource pinSource,  bool customerComing)  $default,) {final _that = this;
switch (_that) {
case _OrderDelivery():
return $default(_that.latitude,_that.longitude,_that.address,_that.building,_that.floor,_that.apartment,_that.directions,_that.phone,_that.fee,_that.distanceMeters,_that.stage,_that.riderUserId,_that.riderName,_that.outAt,_that.deliveredAt,_that.failureReason,_that.cashHandedInAt,_that.cashCollected,_that.courierProviderId,_that.courierProvider,_that.courierName,_that.courierPhone,_that.courierFee,_that.courierCollected,_that.courierJobId,_that.courierTrackingUrl,_that.zoneName,_that.etaMinutes,_that.pinSource,_that.customerComing);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( double? latitude,  double? longitude,  String address,  String? building,  String? floor,  String? apartment,  String? directions,  String phone,  double fee,  int? distanceMeters,  DeliveryStage stage,  String? riderUserId,  String? riderName,  DateTime? outAt,  DateTime? deliveredAt,  String? failureReason,  DateTime? cashHandedInAt,  double? cashCollected,  int? courierProviderId,  String? courierProvider,  String? courierName,  String? courierPhone,  double? courierFee,  double? courierCollected,  String? courierJobId,  String? courierTrackingUrl,  LocalizedText? zoneName,  int? etaMinutes,  PinSource pinSource,  bool customerComing)?  $default,) {final _that = this;
switch (_that) {
case _OrderDelivery() when $default != null:
return $default(_that.latitude,_that.longitude,_that.address,_that.building,_that.floor,_that.apartment,_that.directions,_that.phone,_that.fee,_that.distanceMeters,_that.stage,_that.riderUserId,_that.riderName,_that.outAt,_that.deliveredAt,_that.failureReason,_that.cashHandedInAt,_that.cashCollected,_that.courierProviderId,_that.courierProvider,_that.courierName,_that.courierPhone,_that.courierFee,_that.courierCollected,_that.courierJobId,_that.courierTrackingUrl,_that.zoneName,_that.etaMinutes,_that.pinSource,_that.customerComing);case _:
  return null;

}
}

}

/// @nodoc


class _OrderDelivery extends OrderDelivery {
  const _OrderDelivery({this.latitude, this.longitude, this.address = '', this.building, this.floor, this.apartment, this.directions, this.phone = '', this.fee = 0, this.distanceMeters, this.stage = DeliveryStage.waiting, this.riderUserId, this.riderName, this.outAt, this.deliveredAt, this.failureReason, this.cashHandedInAt, this.cashCollected, this.courierProviderId, this.courierProvider, this.courierName, this.courierPhone, this.courierFee, this.courierCollected, this.courierJobId, this.courierTrackingUrl, this.zoneName, this.etaMinutes, this.pinSource = PinSource.none, this.customerComing = false}): super._();
  

/// The pin; null for an address the till took over the phone without one, which the rider finds
/// by its words
@override final  double? latitude;
@override final  double? longitude;
@override@JsonKey() final  String address;
@override final  String? building;
@override final  String? floor;
@override final  String? apartment;
@override final  String? directions;
@override@JsonKey() final  String phone;
@override@JsonKey() final  double fee;
/// Straight-line from the branch; null without a pin
@override final  int? distanceMeters;
@override@JsonKey() final  DeliveryStage stage;
@override final  String? riderUserId;
@override final  String? riderName;
@override final  DateTime? outAt;
@override final  DateTime? deliveredAt;
/// Why the rider could not hand it over (a code: NoAnswer, Refused, WrongAddress, Other)
@override final  String? failureReason;
/// The till took the rider's cash, which settled the bill
@override final  DateTime? cashHandedInAt;
/// What the till counted in from the rider for it
@override final  double? cashCollected;
/// The courier company that has it instead of a rider; null while a rider has it, or nobody
@override final  int? courierProviderId;
@override final  String? courierProvider;
/// Who the company sent, when it said
@override final  String? courierName;
@override final  String? courierPhone;
/// What the company charges the business for it
@override final  double? courierFee;
/// What the courier collected, once said: the company owes it, nothing is taken in at the till
@override final  double? courierCollected;
/// A connected company's id for the job: set, its own system has it and says who it sends
@override final  String? courierJobId;
/// Where the company lets the courier be followed, when it gave one
@override final  String? courierTrackingUrl;
/// The branch's named area it was priced by ("Maadi Degla"), as it was called when the order was placed
@override final  LocalizedText? zoneName;
/// About how many minutes that area takes, when the owner said
@override final  int? etaMinutes;
/// Where the pin came from
@override@JsonKey() final  PinSource pinSource;
/// The customer said they are coming down to meet the rider
@override@JsonKey() final  bool customerComing;

/// Create a copy of OrderDelivery
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderDeliveryCopyWith<_OrderDelivery> get copyWith => __$OrderDeliveryCopyWithImpl<_OrderDelivery>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderDelivery&&(identical(other.latitude, latitude) || other.latitude == latitude)&&(identical(other.longitude, longitude) || other.longitude == longitude)&&(identical(other.address, address) || other.address == address)&&(identical(other.building, building) || other.building == building)&&(identical(other.floor, floor) || other.floor == floor)&&(identical(other.apartment, apartment) || other.apartment == apartment)&&(identical(other.directions, directions) || other.directions == directions)&&(identical(other.phone, phone) || other.phone == phone)&&(identical(other.fee, fee) || other.fee == fee)&&(identical(other.distanceMeters, distanceMeters) || other.distanceMeters == distanceMeters)&&(identical(other.stage, stage) || other.stage == stage)&&(identical(other.riderUserId, riderUserId) || other.riderUserId == riderUserId)&&(identical(other.riderName, riderName) || other.riderName == riderName)&&(identical(other.outAt, outAt) || other.outAt == outAt)&&(identical(other.deliveredAt, deliveredAt) || other.deliveredAt == deliveredAt)&&(identical(other.failureReason, failureReason) || other.failureReason == failureReason)&&(identical(other.cashHandedInAt, cashHandedInAt) || other.cashHandedInAt == cashHandedInAt)&&(identical(other.cashCollected, cashCollected) || other.cashCollected == cashCollected)&&(identical(other.courierProviderId, courierProviderId) || other.courierProviderId == courierProviderId)&&(identical(other.courierProvider, courierProvider) || other.courierProvider == courierProvider)&&(identical(other.courierName, courierName) || other.courierName == courierName)&&(identical(other.courierPhone, courierPhone) || other.courierPhone == courierPhone)&&(identical(other.courierFee, courierFee) || other.courierFee == courierFee)&&(identical(other.courierCollected, courierCollected) || other.courierCollected == courierCollected)&&(identical(other.courierJobId, courierJobId) || other.courierJobId == courierJobId)&&(identical(other.courierTrackingUrl, courierTrackingUrl) || other.courierTrackingUrl == courierTrackingUrl)&&(identical(other.zoneName, zoneName) || other.zoneName == zoneName)&&(identical(other.etaMinutes, etaMinutes) || other.etaMinutes == etaMinutes)&&(identical(other.pinSource, pinSource) || other.pinSource == pinSource)&&(identical(other.customerComing, customerComing) || other.customerComing == customerComing));
}


@override
int get hashCode => Object.hashAll([runtimeType,latitude,longitude,address,building,floor,apartment,directions,phone,fee,distanceMeters,stage,riderUserId,riderName,outAt,deliveredAt,failureReason,cashHandedInAt,cashCollected,courierProviderId,courierProvider,courierName,courierPhone,courierFee,courierCollected,courierJobId,courierTrackingUrl,zoneName,etaMinutes,pinSource,customerComing]);

@override
String toString() {
  return 'OrderDelivery(latitude: $latitude, longitude: $longitude, address: $address, building: $building, floor: $floor, apartment: $apartment, directions: $directions, phone: $phone, fee: $fee, distanceMeters: $distanceMeters, stage: $stage, riderUserId: $riderUserId, riderName: $riderName, outAt: $outAt, deliveredAt: $deliveredAt, failureReason: $failureReason, cashHandedInAt: $cashHandedInAt, cashCollected: $cashCollected, courierProviderId: $courierProviderId, courierProvider: $courierProvider, courierName: $courierName, courierPhone: $courierPhone, courierFee: $courierFee, courierCollected: $courierCollected, courierJobId: $courierJobId, courierTrackingUrl: $courierTrackingUrl, zoneName: $zoneName, etaMinutes: $etaMinutes, pinSource: $pinSource, customerComing: $customerComing)';
}


}

/// @nodoc
abstract mixin class _$OrderDeliveryCopyWith<$Res> implements $OrderDeliveryCopyWith<$Res> {
  factory _$OrderDeliveryCopyWith(_OrderDelivery value, $Res Function(_OrderDelivery) _then) = __$OrderDeliveryCopyWithImpl;
@override @useResult
$Res call({
 double? latitude, double? longitude, String address, String? building, String? floor, String? apartment, String? directions, String phone, double fee, int? distanceMeters, DeliveryStage stage, String? riderUserId, String? riderName, DateTime? outAt, DateTime? deliveredAt, String? failureReason, DateTime? cashHandedInAt, double? cashCollected, int? courierProviderId, String? courierProvider, String? courierName, String? courierPhone, double? courierFee, double? courierCollected, String? courierJobId, String? courierTrackingUrl, LocalizedText? zoneName, int? etaMinutes, PinSource pinSource, bool customerComing
});


@override $LocalizedTextCopyWith<$Res>? get zoneName;

}
/// @nodoc
class __$OrderDeliveryCopyWithImpl<$Res>
    implements _$OrderDeliveryCopyWith<$Res> {
  __$OrderDeliveryCopyWithImpl(this._self, this._then);

  final _OrderDelivery _self;
  final $Res Function(_OrderDelivery) _then;

/// Create a copy of OrderDelivery
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? latitude = freezed,Object? longitude = freezed,Object? address = null,Object? building = freezed,Object? floor = freezed,Object? apartment = freezed,Object? directions = freezed,Object? phone = null,Object? fee = null,Object? distanceMeters = freezed,Object? stage = null,Object? riderUserId = freezed,Object? riderName = freezed,Object? outAt = freezed,Object? deliveredAt = freezed,Object? failureReason = freezed,Object? cashHandedInAt = freezed,Object? cashCollected = freezed,Object? courierProviderId = freezed,Object? courierProvider = freezed,Object? courierName = freezed,Object? courierPhone = freezed,Object? courierFee = freezed,Object? courierCollected = freezed,Object? courierJobId = freezed,Object? courierTrackingUrl = freezed,Object? zoneName = freezed,Object? etaMinutes = freezed,Object? pinSource = null,Object? customerComing = null,}) {
  return _then(_OrderDelivery(
latitude: freezed == latitude ? _self.latitude : latitude // ignore: cast_nullable_to_non_nullable
as double?,longitude: freezed == longitude ? _self.longitude : longitude // ignore: cast_nullable_to_non_nullable
as double?,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,building: freezed == building ? _self.building : building // ignore: cast_nullable_to_non_nullable
as String?,floor: freezed == floor ? _self.floor : floor // ignore: cast_nullable_to_non_nullable
as String?,apartment: freezed == apartment ? _self.apartment : apartment // ignore: cast_nullable_to_non_nullable
as String?,directions: freezed == directions ? _self.directions : directions // ignore: cast_nullable_to_non_nullable
as String?,phone: null == phone ? _self.phone : phone // ignore: cast_nullable_to_non_nullable
as String,fee: null == fee ? _self.fee : fee // ignore: cast_nullable_to_non_nullable
as double,distanceMeters: freezed == distanceMeters ? _self.distanceMeters : distanceMeters // ignore: cast_nullable_to_non_nullable
as int?,stage: null == stage ? _self.stage : stage // ignore: cast_nullable_to_non_nullable
as DeliveryStage,riderUserId: freezed == riderUserId ? _self.riderUserId : riderUserId // ignore: cast_nullable_to_non_nullable
as String?,riderName: freezed == riderName ? _self.riderName : riderName // ignore: cast_nullable_to_non_nullable
as String?,outAt: freezed == outAt ? _self.outAt : outAt // ignore: cast_nullable_to_non_nullable
as DateTime?,deliveredAt: freezed == deliveredAt ? _self.deliveredAt : deliveredAt // ignore: cast_nullable_to_non_nullable
as DateTime?,failureReason: freezed == failureReason ? _self.failureReason : failureReason // ignore: cast_nullable_to_non_nullable
as String?,cashHandedInAt: freezed == cashHandedInAt ? _self.cashHandedInAt : cashHandedInAt // ignore: cast_nullable_to_non_nullable
as DateTime?,cashCollected: freezed == cashCollected ? _self.cashCollected : cashCollected // ignore: cast_nullable_to_non_nullable
as double?,courierProviderId: freezed == courierProviderId ? _self.courierProviderId : courierProviderId // ignore: cast_nullable_to_non_nullable
as int?,courierProvider: freezed == courierProvider ? _self.courierProvider : courierProvider // ignore: cast_nullable_to_non_nullable
as String?,courierName: freezed == courierName ? _self.courierName : courierName // ignore: cast_nullable_to_non_nullable
as String?,courierPhone: freezed == courierPhone ? _self.courierPhone : courierPhone // ignore: cast_nullable_to_non_nullable
as String?,courierFee: freezed == courierFee ? _self.courierFee : courierFee // ignore: cast_nullable_to_non_nullable
as double?,courierCollected: freezed == courierCollected ? _self.courierCollected : courierCollected // ignore: cast_nullable_to_non_nullable
as double?,courierJobId: freezed == courierJobId ? _self.courierJobId : courierJobId // ignore: cast_nullable_to_non_nullable
as String?,courierTrackingUrl: freezed == courierTrackingUrl ? _self.courierTrackingUrl : courierTrackingUrl // ignore: cast_nullable_to_non_nullable
as String?,zoneName: freezed == zoneName ? _self.zoneName : zoneName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,etaMinutes: freezed == etaMinutes ? _self.etaMinutes : etaMinutes // ignore: cast_nullable_to_non_nullable
as int?,pinSource: null == pinSource ? _self.pinSource : pinSource // ignore: cast_nullable_to_non_nullable
as PinSource,customerComing: null == customerComing ? _self.customerComing : customerComing // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}

/// Create a copy of OrderDelivery
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get zoneName {
    if (_self.zoneName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.zoneName!, (value) {
    return _then(_self.copyWith(zoneName: value));
  });
}
}

/// @nodoc
mixin _$DeliveryOrder {

/// The order's id, which is also the number the till and the customer see
 int get orderNumber;/// The branch it leaves from: where the bag is collected (null from a server that does not say)
 int? get branchId;/// Whether a kitchen screen will say when it is ready: false when all of it went to kitchen
/// printers (nobody marks those ready), null when the server cannot tell and the business's
/// having screens at all decides
 bool? get kitchenMarksReady; DateTime? get date; DateTime? get confirmedAt;/// The kitchen finished it: it can leave
 DateTime? get readyAt; DateTime? get paidAt; String? get customerName; String? get customerNote;/// The cashier who took the phone order, by name
 String? get takenByName;/// The branch whose till took it and sent it here; null when it was taken here
 int? get takenAtBranchId;/// Cash to collect at the door, the delivery fee in
 double get total;/// What the server says is collected at the door; the total when it does not say
 double? get toCollectSaid; List<DeliveryLine> get items; OrderDelivery get delivery;
/// Create a copy of DeliveryOrder
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$DeliveryOrderCopyWith<DeliveryOrder> get copyWith => _$DeliveryOrderCopyWithImpl<DeliveryOrder>(this as DeliveryOrder, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is DeliveryOrder&&(identical(other.orderNumber, orderNumber) || other.orderNumber == orderNumber)&&(identical(other.branchId, branchId) || other.branchId == branchId)&&(identical(other.kitchenMarksReady, kitchenMarksReady) || other.kitchenMarksReady == kitchenMarksReady)&&(identical(other.date, date) || other.date == date)&&(identical(other.confirmedAt, confirmedAt) || other.confirmedAt == confirmedAt)&&(identical(other.readyAt, readyAt) || other.readyAt == readyAt)&&(identical(other.paidAt, paidAt) || other.paidAt == paidAt)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.customerNote, customerNote) || other.customerNote == customerNote)&&(identical(other.takenByName, takenByName) || other.takenByName == takenByName)&&(identical(other.takenAtBranchId, takenAtBranchId) || other.takenAtBranchId == takenAtBranchId)&&(identical(other.total, total) || other.total == total)&&(identical(other.toCollectSaid, toCollectSaid) || other.toCollectSaid == toCollectSaid)&&const DeepCollectionEquality().equals(other.items, items)&&(identical(other.delivery, delivery) || other.delivery == delivery));
}


@override
int get hashCode => Object.hash(runtimeType,orderNumber,branchId,kitchenMarksReady,date,confirmedAt,readyAt,paidAt,customerName,customerNote,takenByName,takenAtBranchId,total,toCollectSaid,const DeepCollectionEquality().hash(items),delivery);

@override
String toString() {
  return 'DeliveryOrder(orderNumber: $orderNumber, branchId: $branchId, kitchenMarksReady: $kitchenMarksReady, date: $date, confirmedAt: $confirmedAt, readyAt: $readyAt, paidAt: $paidAt, customerName: $customerName, customerNote: $customerNote, takenByName: $takenByName, takenAtBranchId: $takenAtBranchId, total: $total, toCollectSaid: $toCollectSaid, items: $items, delivery: $delivery)';
}


}

/// @nodoc
abstract mixin class $DeliveryOrderCopyWith<$Res>  {
  factory $DeliveryOrderCopyWith(DeliveryOrder value, $Res Function(DeliveryOrder) _then) = _$DeliveryOrderCopyWithImpl;
@useResult
$Res call({
 int orderNumber, int? branchId, bool? kitchenMarksReady, DateTime? date, DateTime? confirmedAt, DateTime? readyAt, DateTime? paidAt, String? customerName, String? customerNote, String? takenByName, int? takenAtBranchId, double total, double? toCollectSaid, List<DeliveryLine> items, OrderDelivery delivery
});


$OrderDeliveryCopyWith<$Res> get delivery;

}
/// @nodoc
class _$DeliveryOrderCopyWithImpl<$Res>
    implements $DeliveryOrderCopyWith<$Res> {
  _$DeliveryOrderCopyWithImpl(this._self, this._then);

  final DeliveryOrder _self;
  final $Res Function(DeliveryOrder) _then;

/// Create a copy of DeliveryOrder
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? orderNumber = null,Object? branchId = freezed,Object? kitchenMarksReady = freezed,Object? date = freezed,Object? confirmedAt = freezed,Object? readyAt = freezed,Object? paidAt = freezed,Object? customerName = freezed,Object? customerNote = freezed,Object? takenByName = freezed,Object? takenAtBranchId = freezed,Object? total = null,Object? toCollectSaid = freezed,Object? items = null,Object? delivery = null,}) {
  return _then(_self.copyWith(
orderNumber: null == orderNumber ? _self.orderNumber : orderNumber // ignore: cast_nullable_to_non_nullable
as int,branchId: freezed == branchId ? _self.branchId : branchId // ignore: cast_nullable_to_non_nullable
as int?,kitchenMarksReady: freezed == kitchenMarksReady ? _self.kitchenMarksReady : kitchenMarksReady // ignore: cast_nullable_to_non_nullable
as bool?,date: freezed == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime?,confirmedAt: freezed == confirmedAt ? _self.confirmedAt : confirmedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,readyAt: freezed == readyAt ? _self.readyAt : readyAt // ignore: cast_nullable_to_non_nullable
as DateTime?,paidAt: freezed == paidAt ? _self.paidAt : paidAt // ignore: cast_nullable_to_non_nullable
as DateTime?,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,customerNote: freezed == customerNote ? _self.customerNote : customerNote // ignore: cast_nullable_to_non_nullable
as String?,takenByName: freezed == takenByName ? _self.takenByName : takenByName // ignore: cast_nullable_to_non_nullable
as String?,takenAtBranchId: freezed == takenAtBranchId ? _self.takenAtBranchId : takenAtBranchId // ignore: cast_nullable_to_non_nullable
as int?,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as double,toCollectSaid: freezed == toCollectSaid ? _self.toCollectSaid : toCollectSaid // ignore: cast_nullable_to_non_nullable
as double?,items: null == items ? _self.items : items // ignore: cast_nullable_to_non_nullable
as List<DeliveryLine>,delivery: null == delivery ? _self.delivery : delivery // ignore: cast_nullable_to_non_nullable
as OrderDelivery,
  ));
}
/// Create a copy of DeliveryOrder
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderDeliveryCopyWith<$Res> get delivery {
  
  return $OrderDeliveryCopyWith<$Res>(_self.delivery, (value) {
    return _then(_self.copyWith(delivery: value));
  });
}
}


/// Adds pattern-matching-related methods to [DeliveryOrder].
extension DeliveryOrderPatterns on DeliveryOrder {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _DeliveryOrder value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _DeliveryOrder() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _DeliveryOrder value)  $default,){
final _that = this;
switch (_that) {
case _DeliveryOrder():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _DeliveryOrder value)?  $default,){
final _that = this;
switch (_that) {
case _DeliveryOrder() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int orderNumber,  int? branchId,  bool? kitchenMarksReady,  DateTime? date,  DateTime? confirmedAt,  DateTime? readyAt,  DateTime? paidAt,  String? customerName,  String? customerNote,  String? takenByName,  int? takenAtBranchId,  double total,  double? toCollectSaid,  List<DeliveryLine> items,  OrderDelivery delivery)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _DeliveryOrder() when $default != null:
return $default(_that.orderNumber,_that.branchId,_that.kitchenMarksReady,_that.date,_that.confirmedAt,_that.readyAt,_that.paidAt,_that.customerName,_that.customerNote,_that.takenByName,_that.takenAtBranchId,_that.total,_that.toCollectSaid,_that.items,_that.delivery);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int orderNumber,  int? branchId,  bool? kitchenMarksReady,  DateTime? date,  DateTime? confirmedAt,  DateTime? readyAt,  DateTime? paidAt,  String? customerName,  String? customerNote,  String? takenByName,  int? takenAtBranchId,  double total,  double? toCollectSaid,  List<DeliveryLine> items,  OrderDelivery delivery)  $default,) {final _that = this;
switch (_that) {
case _DeliveryOrder():
return $default(_that.orderNumber,_that.branchId,_that.kitchenMarksReady,_that.date,_that.confirmedAt,_that.readyAt,_that.paidAt,_that.customerName,_that.customerNote,_that.takenByName,_that.takenAtBranchId,_that.total,_that.toCollectSaid,_that.items,_that.delivery);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int orderNumber,  int? branchId,  bool? kitchenMarksReady,  DateTime? date,  DateTime? confirmedAt,  DateTime? readyAt,  DateTime? paidAt,  String? customerName,  String? customerNote,  String? takenByName,  int? takenAtBranchId,  double total,  double? toCollectSaid,  List<DeliveryLine> items,  OrderDelivery delivery)?  $default,) {final _that = this;
switch (_that) {
case _DeliveryOrder() when $default != null:
return $default(_that.orderNumber,_that.branchId,_that.kitchenMarksReady,_that.date,_that.confirmedAt,_that.readyAt,_that.paidAt,_that.customerName,_that.customerNote,_that.takenByName,_that.takenAtBranchId,_that.total,_that.toCollectSaid,_that.items,_that.delivery);case _:
  return null;

}
}

}

/// @nodoc


class _DeliveryOrder extends DeliveryOrder {
  const _DeliveryOrder({required this.orderNumber, this.branchId, this.kitchenMarksReady, this.date, this.confirmedAt, this.readyAt, this.paidAt, this.customerName, this.customerNote, this.takenByName, this.takenAtBranchId, required this.total, this.toCollectSaid, final  List<DeliveryLine> items = const [], this.delivery = const OrderDelivery()}): _items = items,super._();
  

/// The order's id, which is also the number the till and the customer see
@override final  int orderNumber;
/// The branch it leaves from: where the bag is collected (null from a server that does not say)
@override final  int? branchId;
/// Whether a kitchen screen will say when it is ready: false when all of it went to kitchen
/// printers (nobody marks those ready), null when the server cannot tell and the business's
/// having screens at all decides
@override final  bool? kitchenMarksReady;
@override final  DateTime? date;
@override final  DateTime? confirmedAt;
/// The kitchen finished it: it can leave
@override final  DateTime? readyAt;
@override final  DateTime? paidAt;
@override final  String? customerName;
@override final  String? customerNote;
/// The cashier who took the phone order, by name
@override final  String? takenByName;
/// The branch whose till took it and sent it here; null when it was taken here
@override final  int? takenAtBranchId;
/// Cash to collect at the door, the delivery fee in
@override final  double total;
/// What the server says is collected at the door; the total when it does not say
@override final  double? toCollectSaid;
 final  List<DeliveryLine> _items;
@override@JsonKey() List<DeliveryLine> get items {
  if (_items is EqualUnmodifiableListView) return _items;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_items);
}

@override@JsonKey() final  OrderDelivery delivery;

/// Create a copy of DeliveryOrder
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$DeliveryOrderCopyWith<_DeliveryOrder> get copyWith => __$DeliveryOrderCopyWithImpl<_DeliveryOrder>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _DeliveryOrder&&(identical(other.orderNumber, orderNumber) || other.orderNumber == orderNumber)&&(identical(other.branchId, branchId) || other.branchId == branchId)&&(identical(other.kitchenMarksReady, kitchenMarksReady) || other.kitchenMarksReady == kitchenMarksReady)&&(identical(other.date, date) || other.date == date)&&(identical(other.confirmedAt, confirmedAt) || other.confirmedAt == confirmedAt)&&(identical(other.readyAt, readyAt) || other.readyAt == readyAt)&&(identical(other.paidAt, paidAt) || other.paidAt == paidAt)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.customerNote, customerNote) || other.customerNote == customerNote)&&(identical(other.takenByName, takenByName) || other.takenByName == takenByName)&&(identical(other.takenAtBranchId, takenAtBranchId) || other.takenAtBranchId == takenAtBranchId)&&(identical(other.total, total) || other.total == total)&&(identical(other.toCollectSaid, toCollectSaid) || other.toCollectSaid == toCollectSaid)&&const DeepCollectionEquality().equals(other._items, _items)&&(identical(other.delivery, delivery) || other.delivery == delivery));
}


@override
int get hashCode => Object.hash(runtimeType,orderNumber,branchId,kitchenMarksReady,date,confirmedAt,readyAt,paidAt,customerName,customerNote,takenByName,takenAtBranchId,total,toCollectSaid,const DeepCollectionEquality().hash(_items),delivery);

@override
String toString() {
  return 'DeliveryOrder(orderNumber: $orderNumber, branchId: $branchId, kitchenMarksReady: $kitchenMarksReady, date: $date, confirmedAt: $confirmedAt, readyAt: $readyAt, paidAt: $paidAt, customerName: $customerName, customerNote: $customerNote, takenByName: $takenByName, takenAtBranchId: $takenAtBranchId, total: $total, toCollectSaid: $toCollectSaid, items: $items, delivery: $delivery)';
}


}

/// @nodoc
abstract mixin class _$DeliveryOrderCopyWith<$Res> implements $DeliveryOrderCopyWith<$Res> {
  factory _$DeliveryOrderCopyWith(_DeliveryOrder value, $Res Function(_DeliveryOrder) _then) = __$DeliveryOrderCopyWithImpl;
@override @useResult
$Res call({
 int orderNumber, int? branchId, bool? kitchenMarksReady, DateTime? date, DateTime? confirmedAt, DateTime? readyAt, DateTime? paidAt, String? customerName, String? customerNote, String? takenByName, int? takenAtBranchId, double total, double? toCollectSaid, List<DeliveryLine> items, OrderDelivery delivery
});


@override $OrderDeliveryCopyWith<$Res> get delivery;

}
/// @nodoc
class __$DeliveryOrderCopyWithImpl<$Res>
    implements _$DeliveryOrderCopyWith<$Res> {
  __$DeliveryOrderCopyWithImpl(this._self, this._then);

  final _DeliveryOrder _self;
  final $Res Function(_DeliveryOrder) _then;

/// Create a copy of DeliveryOrder
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? orderNumber = null,Object? branchId = freezed,Object? kitchenMarksReady = freezed,Object? date = freezed,Object? confirmedAt = freezed,Object? readyAt = freezed,Object? paidAt = freezed,Object? customerName = freezed,Object? customerNote = freezed,Object? takenByName = freezed,Object? takenAtBranchId = freezed,Object? total = null,Object? toCollectSaid = freezed,Object? items = null,Object? delivery = null,}) {
  return _then(_DeliveryOrder(
orderNumber: null == orderNumber ? _self.orderNumber : orderNumber // ignore: cast_nullable_to_non_nullable
as int,branchId: freezed == branchId ? _self.branchId : branchId // ignore: cast_nullable_to_non_nullable
as int?,kitchenMarksReady: freezed == kitchenMarksReady ? _self.kitchenMarksReady : kitchenMarksReady // ignore: cast_nullable_to_non_nullable
as bool?,date: freezed == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime?,confirmedAt: freezed == confirmedAt ? _self.confirmedAt : confirmedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,readyAt: freezed == readyAt ? _self.readyAt : readyAt // ignore: cast_nullable_to_non_nullable
as DateTime?,paidAt: freezed == paidAt ? _self.paidAt : paidAt // ignore: cast_nullable_to_non_nullable
as DateTime?,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,customerNote: freezed == customerNote ? _self.customerNote : customerNote // ignore: cast_nullable_to_non_nullable
as String?,takenByName: freezed == takenByName ? _self.takenByName : takenByName // ignore: cast_nullable_to_non_nullable
as String?,takenAtBranchId: freezed == takenAtBranchId ? _self.takenAtBranchId : takenAtBranchId // ignore: cast_nullable_to_non_nullable
as int?,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as double,toCollectSaid: freezed == toCollectSaid ? _self.toCollectSaid : toCollectSaid // ignore: cast_nullable_to_non_nullable
as double?,items: null == items ? _self._items : items // ignore: cast_nullable_to_non_nullable
as List<DeliveryLine>,delivery: null == delivery ? _self.delivery : delivery // ignore: cast_nullable_to_non_nullable
as OrderDelivery,
  ));
}

/// Create a copy of DeliveryOrder
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderDeliveryCopyWith<$Res> get delivery {
  
  return $OrderDeliveryCopyWith<$Res>(_self.delivery, (value) {
    return _then(_self.copyWith(delivery: value));
  });
}
}

// dart format on
