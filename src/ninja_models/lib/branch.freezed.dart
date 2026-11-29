// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'branch.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$Branch {

 int get id; LocalizedText get name; LocalizedText? get address; String? get phone; int get displayOrder; String get dayStartTime; String get dayEndTime; bool get isOrderingEnabled; bool get isReservationsEnabled;/// Printed on receipts, when the branch has one
 String? get taxNumber;/// The line under the receipt; the app's own thank-you when empty
 LocalizedText? get receiptFooter;/// Whether the branch is open to customers at all (a closed one is still listed, said so)
 bool get isActive;/// The branch's point, when the owner put it on the map
 double? get latitude; double? get longitude;/// The branch's delivery terms: whether it delivers, how far, its fee and minimum, and whether only signed-in customers may order one
 bool get isDeliveryEnabled; double? get deliveryRadiusKm; double get deliveryFee; double get deliveryMinimumOrder; bool get requireSignInForDelivery;
/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$BranchCopyWith<Branch> get copyWith => _$BranchCopyWithImpl<Branch>(this as Branch, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Branch&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.address, address) || other.address == address)&&(identical(other.phone, phone) || other.phone == phone)&&(identical(other.displayOrder, displayOrder) || other.displayOrder == displayOrder)&&(identical(other.dayStartTime, dayStartTime) || other.dayStartTime == dayStartTime)&&(identical(other.dayEndTime, dayEndTime) || other.dayEndTime == dayEndTime)&&(identical(other.isOrderingEnabled, isOrderingEnabled) || other.isOrderingEnabled == isOrderingEnabled)&&(identical(other.isReservationsEnabled, isReservationsEnabled) || other.isReservationsEnabled == isReservationsEnabled)&&(identical(other.taxNumber, taxNumber) || other.taxNumber == taxNumber)&&(identical(other.receiptFooter, receiptFooter) || other.receiptFooter == receiptFooter)&&(identical(other.isActive, isActive) || other.isActive == isActive)&&(identical(other.latitude, latitude) || other.latitude == latitude)&&(identical(other.longitude, longitude) || other.longitude == longitude)&&(identical(other.isDeliveryEnabled, isDeliveryEnabled) || other.isDeliveryEnabled == isDeliveryEnabled)&&(identical(other.deliveryRadiusKm, deliveryRadiusKm) || other.deliveryRadiusKm == deliveryRadiusKm)&&(identical(other.deliveryFee, deliveryFee) || other.deliveryFee == deliveryFee)&&(identical(other.deliveryMinimumOrder, deliveryMinimumOrder) || other.deliveryMinimumOrder == deliveryMinimumOrder)&&(identical(other.requireSignInForDelivery, requireSignInForDelivery) || other.requireSignInForDelivery == requireSignInForDelivery));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,name,address,phone,displayOrder,dayStartTime,dayEndTime,isOrderingEnabled,isReservationsEnabled,taxNumber,receiptFooter,isActive,latitude,longitude,isDeliveryEnabled,deliveryRadiusKm,deliveryFee,deliveryMinimumOrder,requireSignInForDelivery]);

@override
String toString() {
  return 'Branch(id: $id, name: $name, address: $address, phone: $phone, displayOrder: $displayOrder, dayStartTime: $dayStartTime, dayEndTime: $dayEndTime, isOrderingEnabled: $isOrderingEnabled, isReservationsEnabled: $isReservationsEnabled, taxNumber: $taxNumber, receiptFooter: $receiptFooter, isActive: $isActive, latitude: $latitude, longitude: $longitude, isDeliveryEnabled: $isDeliveryEnabled, deliveryRadiusKm: $deliveryRadiusKm, deliveryFee: $deliveryFee, deliveryMinimumOrder: $deliveryMinimumOrder, requireSignInForDelivery: $requireSignInForDelivery)';
}


}

/// @nodoc
abstract mixin class $BranchCopyWith<$Res>  {
  factory $BranchCopyWith(Branch value, $Res Function(Branch) _then) = _$BranchCopyWithImpl;
@useResult
$Res call({
 int id, LocalizedText name, LocalizedText? address, String? phone, int displayOrder, String dayStartTime, String dayEndTime, bool isOrderingEnabled, bool isReservationsEnabled, String? taxNumber, LocalizedText? receiptFooter, bool isActive, double? latitude, double? longitude, bool isDeliveryEnabled, double? deliveryRadiusKm, double deliveryFee, double deliveryMinimumOrder, bool requireSignInForDelivery
});


$LocalizedTextCopyWith<$Res> get name;$LocalizedTextCopyWith<$Res>? get address;$LocalizedTextCopyWith<$Res>? get receiptFooter;

}
/// @nodoc
class _$BranchCopyWithImpl<$Res>
    implements $BranchCopyWith<$Res> {
  _$BranchCopyWithImpl(this._self, this._then);

  final Branch _self;
  final $Res Function(Branch) _then;

/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? name = null,Object? address = freezed,Object? phone = freezed,Object? displayOrder = null,Object? dayStartTime = null,Object? dayEndTime = null,Object? isOrderingEnabled = null,Object? isReservationsEnabled = null,Object? taxNumber = freezed,Object? receiptFooter = freezed,Object? isActive = null,Object? latitude = freezed,Object? longitude = freezed,Object? isDeliveryEnabled = null,Object? deliveryRadiusKm = freezed,Object? deliveryFee = null,Object? deliveryMinimumOrder = null,Object? requireSignInForDelivery = null,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,address: freezed == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as LocalizedText?,phone: freezed == phone ? _self.phone : phone // ignore: cast_nullable_to_non_nullable
as String?,displayOrder: null == displayOrder ? _self.displayOrder : displayOrder // ignore: cast_nullable_to_non_nullable
as int,dayStartTime: null == dayStartTime ? _self.dayStartTime : dayStartTime // ignore: cast_nullable_to_non_nullable
as String,dayEndTime: null == dayEndTime ? _self.dayEndTime : dayEndTime // ignore: cast_nullable_to_non_nullable
as String,isOrderingEnabled: null == isOrderingEnabled ? _self.isOrderingEnabled : isOrderingEnabled // ignore: cast_nullable_to_non_nullable
as bool,isReservationsEnabled: null == isReservationsEnabled ? _self.isReservationsEnabled : isReservationsEnabled // ignore: cast_nullable_to_non_nullable
as bool,taxNumber: freezed == taxNumber ? _self.taxNumber : taxNumber // ignore: cast_nullable_to_non_nullable
as String?,receiptFooter: freezed == receiptFooter ? _self.receiptFooter : receiptFooter // ignore: cast_nullable_to_non_nullable
as LocalizedText?,isActive: null == isActive ? _self.isActive : isActive // ignore: cast_nullable_to_non_nullable
as bool,latitude: freezed == latitude ? _self.latitude : latitude // ignore: cast_nullable_to_non_nullable
as double?,longitude: freezed == longitude ? _self.longitude : longitude // ignore: cast_nullable_to_non_nullable
as double?,isDeliveryEnabled: null == isDeliveryEnabled ? _self.isDeliveryEnabled : isDeliveryEnabled // ignore: cast_nullable_to_non_nullable
as bool,deliveryRadiusKm: freezed == deliveryRadiusKm ? _self.deliveryRadiusKm : deliveryRadiusKm // ignore: cast_nullable_to_non_nullable
as double?,deliveryFee: null == deliveryFee ? _self.deliveryFee : deliveryFee // ignore: cast_nullable_to_non_nullable
as double,deliveryMinimumOrder: null == deliveryMinimumOrder ? _self.deliveryMinimumOrder : deliveryMinimumOrder // ignore: cast_nullable_to_non_nullable
as double,requireSignInForDelivery: null == requireSignInForDelivery ? _self.requireSignInForDelivery : requireSignInForDelivery // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}
/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get address {
    if (_self.address == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.address!, (value) {
    return _then(_self.copyWith(address: value));
  });
}/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get receiptFooter {
    if (_self.receiptFooter == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.receiptFooter!, (value) {
    return _then(_self.copyWith(receiptFooter: value));
  });
}
}


/// Adds pattern-matching-related methods to [Branch].
extension BranchPatterns on Branch {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Branch value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Branch() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Branch value)  $default,){
final _that = this;
switch (_that) {
case _Branch():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Branch value)?  $default,){
final _that = this;
switch (_that) {
case _Branch() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  LocalizedText name,  LocalizedText? address,  String? phone,  int displayOrder,  String dayStartTime,  String dayEndTime,  bool isOrderingEnabled,  bool isReservationsEnabled,  String? taxNumber,  LocalizedText? receiptFooter,  bool isActive,  double? latitude,  double? longitude,  bool isDeliveryEnabled,  double? deliveryRadiusKm,  double deliveryFee,  double deliveryMinimumOrder,  bool requireSignInForDelivery)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Branch() when $default != null:
return $default(_that.id,_that.name,_that.address,_that.phone,_that.displayOrder,_that.dayStartTime,_that.dayEndTime,_that.isOrderingEnabled,_that.isReservationsEnabled,_that.taxNumber,_that.receiptFooter,_that.isActive,_that.latitude,_that.longitude,_that.isDeliveryEnabled,_that.deliveryRadiusKm,_that.deliveryFee,_that.deliveryMinimumOrder,_that.requireSignInForDelivery);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  LocalizedText name,  LocalizedText? address,  String? phone,  int displayOrder,  String dayStartTime,  String dayEndTime,  bool isOrderingEnabled,  bool isReservationsEnabled,  String? taxNumber,  LocalizedText? receiptFooter,  bool isActive,  double? latitude,  double? longitude,  bool isDeliveryEnabled,  double? deliveryRadiusKm,  double deliveryFee,  double deliveryMinimumOrder,  bool requireSignInForDelivery)  $default,) {final _that = this;
switch (_that) {
case _Branch():
return $default(_that.id,_that.name,_that.address,_that.phone,_that.displayOrder,_that.dayStartTime,_that.dayEndTime,_that.isOrderingEnabled,_that.isReservationsEnabled,_that.taxNumber,_that.receiptFooter,_that.isActive,_that.latitude,_that.longitude,_that.isDeliveryEnabled,_that.deliveryRadiusKm,_that.deliveryFee,_that.deliveryMinimumOrder,_that.requireSignInForDelivery);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  LocalizedText name,  LocalizedText? address,  String? phone,  int displayOrder,  String dayStartTime,  String dayEndTime,  bool isOrderingEnabled,  bool isReservationsEnabled,  String? taxNumber,  LocalizedText? receiptFooter,  bool isActive,  double? latitude,  double? longitude,  bool isDeliveryEnabled,  double? deliveryRadiusKm,  double deliveryFee,  double deliveryMinimumOrder,  bool requireSignInForDelivery)?  $default,) {final _that = this;
switch (_that) {
case _Branch() when $default != null:
return $default(_that.id,_that.name,_that.address,_that.phone,_that.displayOrder,_that.dayStartTime,_that.dayEndTime,_that.isOrderingEnabled,_that.isReservationsEnabled,_that.taxNumber,_that.receiptFooter,_that.isActive,_that.latitude,_that.longitude,_that.isDeliveryEnabled,_that.deliveryRadiusKm,_that.deliveryFee,_that.deliveryMinimumOrder,_that.requireSignInForDelivery);case _:
  return null;

}
}

}

/// @nodoc


class _Branch extends Branch {
  const _Branch({required this.id, required this.name, this.address, this.phone, required this.displayOrder, this.dayStartTime = '17:00', this.dayEndTime = '05:00', this.isOrderingEnabled = true, this.isReservationsEnabled = true, this.taxNumber, this.receiptFooter, this.isActive = true, this.latitude, this.longitude, this.isDeliveryEnabled = false, this.deliveryRadiusKm, this.deliveryFee = 0, this.deliveryMinimumOrder = 0, this.requireSignInForDelivery = false}): super._();
  

@override final  int id;
@override final  LocalizedText name;
@override final  LocalizedText? address;
@override final  String? phone;
@override final  int displayOrder;
@override@JsonKey() final  String dayStartTime;
@override@JsonKey() final  String dayEndTime;
@override@JsonKey() final  bool isOrderingEnabled;
@override@JsonKey() final  bool isReservationsEnabled;
/// Printed on receipts, when the branch has one
@override final  String? taxNumber;
/// The line under the receipt; the app's own thank-you when empty
@override final  LocalizedText? receiptFooter;
/// Whether the branch is open to customers at all (a closed one is still listed, said so)
@override@JsonKey() final  bool isActive;
/// The branch's point, when the owner put it on the map
@override final  double? latitude;
@override final  double? longitude;
/// The branch's delivery terms: whether it delivers, how far, its fee and minimum, and whether only signed-in customers may order one
@override@JsonKey() final  bool isDeliveryEnabled;
@override final  double? deliveryRadiusKm;
@override@JsonKey() final  double deliveryFee;
@override@JsonKey() final  double deliveryMinimumOrder;
@override@JsonKey() final  bool requireSignInForDelivery;

/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$BranchCopyWith<_Branch> get copyWith => __$BranchCopyWithImpl<_Branch>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _Branch&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.address, address) || other.address == address)&&(identical(other.phone, phone) || other.phone == phone)&&(identical(other.displayOrder, displayOrder) || other.displayOrder == displayOrder)&&(identical(other.dayStartTime, dayStartTime) || other.dayStartTime == dayStartTime)&&(identical(other.dayEndTime, dayEndTime) || other.dayEndTime == dayEndTime)&&(identical(other.isOrderingEnabled, isOrderingEnabled) || other.isOrderingEnabled == isOrderingEnabled)&&(identical(other.isReservationsEnabled, isReservationsEnabled) || other.isReservationsEnabled == isReservationsEnabled)&&(identical(other.taxNumber, taxNumber) || other.taxNumber == taxNumber)&&(identical(other.receiptFooter, receiptFooter) || other.receiptFooter == receiptFooter)&&(identical(other.isActive, isActive) || other.isActive == isActive)&&(identical(other.latitude, latitude) || other.latitude == latitude)&&(identical(other.longitude, longitude) || other.longitude == longitude)&&(identical(other.isDeliveryEnabled, isDeliveryEnabled) || other.isDeliveryEnabled == isDeliveryEnabled)&&(identical(other.deliveryRadiusKm, deliveryRadiusKm) || other.deliveryRadiusKm == deliveryRadiusKm)&&(identical(other.deliveryFee, deliveryFee) || other.deliveryFee == deliveryFee)&&(identical(other.deliveryMinimumOrder, deliveryMinimumOrder) || other.deliveryMinimumOrder == deliveryMinimumOrder)&&(identical(other.requireSignInForDelivery, requireSignInForDelivery) || other.requireSignInForDelivery == requireSignInForDelivery));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,name,address,phone,displayOrder,dayStartTime,dayEndTime,isOrderingEnabled,isReservationsEnabled,taxNumber,receiptFooter,isActive,latitude,longitude,isDeliveryEnabled,deliveryRadiusKm,deliveryFee,deliveryMinimumOrder,requireSignInForDelivery]);

@override
String toString() {
  return 'Branch(id: $id, name: $name, address: $address, phone: $phone, displayOrder: $displayOrder, dayStartTime: $dayStartTime, dayEndTime: $dayEndTime, isOrderingEnabled: $isOrderingEnabled, isReservationsEnabled: $isReservationsEnabled, taxNumber: $taxNumber, receiptFooter: $receiptFooter, isActive: $isActive, latitude: $latitude, longitude: $longitude, isDeliveryEnabled: $isDeliveryEnabled, deliveryRadiusKm: $deliveryRadiusKm, deliveryFee: $deliveryFee, deliveryMinimumOrder: $deliveryMinimumOrder, requireSignInForDelivery: $requireSignInForDelivery)';
}


}

/// @nodoc
abstract mixin class _$BranchCopyWith<$Res> implements $BranchCopyWith<$Res> {
  factory _$BranchCopyWith(_Branch value, $Res Function(_Branch) _then) = __$BranchCopyWithImpl;
@override @useResult
$Res call({
 int id, LocalizedText name, LocalizedText? address, String? phone, int displayOrder, String dayStartTime, String dayEndTime, bool isOrderingEnabled, bool isReservationsEnabled, String? taxNumber, LocalizedText? receiptFooter, bool isActive, double? latitude, double? longitude, bool isDeliveryEnabled, double? deliveryRadiusKm, double deliveryFee, double deliveryMinimumOrder, bool requireSignInForDelivery
});


@override $LocalizedTextCopyWith<$Res> get name;@override $LocalizedTextCopyWith<$Res>? get address;@override $LocalizedTextCopyWith<$Res>? get receiptFooter;

}
/// @nodoc
class __$BranchCopyWithImpl<$Res>
    implements _$BranchCopyWith<$Res> {
  __$BranchCopyWithImpl(this._self, this._then);

  final _Branch _self;
  final $Res Function(_Branch) _then;

/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? name = null,Object? address = freezed,Object? phone = freezed,Object? displayOrder = null,Object? dayStartTime = null,Object? dayEndTime = null,Object? isOrderingEnabled = null,Object? isReservationsEnabled = null,Object? taxNumber = freezed,Object? receiptFooter = freezed,Object? isActive = null,Object? latitude = freezed,Object? longitude = freezed,Object? isDeliveryEnabled = null,Object? deliveryRadiusKm = freezed,Object? deliveryFee = null,Object? deliveryMinimumOrder = null,Object? requireSignInForDelivery = null,}) {
  return _then(_Branch(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,address: freezed == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as LocalizedText?,phone: freezed == phone ? _self.phone : phone // ignore: cast_nullable_to_non_nullable
as String?,displayOrder: null == displayOrder ? _self.displayOrder : displayOrder // ignore: cast_nullable_to_non_nullable
as int,dayStartTime: null == dayStartTime ? _self.dayStartTime : dayStartTime // ignore: cast_nullable_to_non_nullable
as String,dayEndTime: null == dayEndTime ? _self.dayEndTime : dayEndTime // ignore: cast_nullable_to_non_nullable
as String,isOrderingEnabled: null == isOrderingEnabled ? _self.isOrderingEnabled : isOrderingEnabled // ignore: cast_nullable_to_non_nullable
as bool,isReservationsEnabled: null == isReservationsEnabled ? _self.isReservationsEnabled : isReservationsEnabled // ignore: cast_nullable_to_non_nullable
as bool,taxNumber: freezed == taxNumber ? _self.taxNumber : taxNumber // ignore: cast_nullable_to_non_nullable
as String?,receiptFooter: freezed == receiptFooter ? _self.receiptFooter : receiptFooter // ignore: cast_nullable_to_non_nullable
as LocalizedText?,isActive: null == isActive ? _self.isActive : isActive // ignore: cast_nullable_to_non_nullable
as bool,latitude: freezed == latitude ? _self.latitude : latitude // ignore: cast_nullable_to_non_nullable
as double?,longitude: freezed == longitude ? _self.longitude : longitude // ignore: cast_nullable_to_non_nullable
as double?,isDeliveryEnabled: null == isDeliveryEnabled ? _self.isDeliveryEnabled : isDeliveryEnabled // ignore: cast_nullable_to_non_nullable
as bool,deliveryRadiusKm: freezed == deliveryRadiusKm ? _self.deliveryRadiusKm : deliveryRadiusKm // ignore: cast_nullable_to_non_nullable
as double?,deliveryFee: null == deliveryFee ? _self.deliveryFee : deliveryFee // ignore: cast_nullable_to_non_nullable
as double,deliveryMinimumOrder: null == deliveryMinimumOrder ? _self.deliveryMinimumOrder : deliveryMinimumOrder // ignore: cast_nullable_to_non_nullable
as double,requireSignInForDelivery: null == requireSignInForDelivery ? _self.requireSignInForDelivery : requireSignInForDelivery // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}

/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get address {
    if (_self.address == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.address!, (value) {
    return _then(_self.copyWith(address: value));
  });
}/// Create a copy of Branch
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get receiptFooter {
    if (_self.receiptFooter == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.receiptFooter!, (value) {
    return _then(_self.copyWith(receiptFooter: value));
  });
}
}

// dart format on
