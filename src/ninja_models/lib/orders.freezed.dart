// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'orders.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$OrderRating {

 int get ratingValue; String? get comment; DateTime get createdAt;
/// Create a copy of OrderRating
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderRatingCopyWith<OrderRating> get copyWith => _$OrderRatingCopyWithImpl<OrderRating>(this as OrderRating, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderRating&&(identical(other.ratingValue, ratingValue) || other.ratingValue == ratingValue)&&(identical(other.comment, comment) || other.comment == comment)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt));
}


@override
int get hashCode => Object.hash(runtimeType,ratingValue,comment,createdAt);

@override
String toString() {
  return 'OrderRating(ratingValue: $ratingValue, comment: $comment, createdAt: $createdAt)';
}


}

/// @nodoc
abstract mixin class $OrderRatingCopyWith<$Res>  {
  factory $OrderRatingCopyWith(OrderRating value, $Res Function(OrderRating) _then) = _$OrderRatingCopyWithImpl;
@useResult
$Res call({
 int ratingValue, String? comment, DateTime createdAt
});




}
/// @nodoc
class _$OrderRatingCopyWithImpl<$Res>
    implements $OrderRatingCopyWith<$Res> {
  _$OrderRatingCopyWithImpl(this._self, this._then);

  final OrderRating _self;
  final $Res Function(OrderRating) _then;

/// Create a copy of OrderRating
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? ratingValue = null,Object? comment = freezed,Object? createdAt = null,}) {
  return _then(_self.copyWith(
ratingValue: null == ratingValue ? _self.ratingValue : ratingValue // ignore: cast_nullable_to_non_nullable
as int,comment: freezed == comment ? _self.comment : comment // ignore: cast_nullable_to_non_nullable
as String?,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderRating].
extension OrderRatingPatterns on OrderRating {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderRating value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderRating() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderRating value)  $default,){
final _that = this;
switch (_that) {
case _OrderRating():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderRating value)?  $default,){
final _that = this;
switch (_that) {
case _OrderRating() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int ratingValue,  String? comment,  DateTime createdAt)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderRating() when $default != null:
return $default(_that.ratingValue,_that.comment,_that.createdAt);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int ratingValue,  String? comment,  DateTime createdAt)  $default,) {final _that = this;
switch (_that) {
case _OrderRating():
return $default(_that.ratingValue,_that.comment,_that.createdAt);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int ratingValue,  String? comment,  DateTime createdAt)?  $default,) {final _that = this;
switch (_that) {
case _OrderRating() when $default != null:
return $default(_that.ratingValue,_that.comment,_that.createdAt);case _:
  return null;

}
}

}

/// @nodoc


class _OrderRating extends OrderRating {
  const _OrderRating({required this.ratingValue, this.comment, required this.createdAt}): super._();
  

@override final  int ratingValue;
@override final  String? comment;
@override final  DateTime createdAt;

/// Create a copy of OrderRating
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderRatingCopyWith<_OrderRating> get copyWith => __$OrderRatingCopyWithImpl<_OrderRating>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderRating&&(identical(other.ratingValue, ratingValue) || other.ratingValue == ratingValue)&&(identical(other.comment, comment) || other.comment == comment)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt));
}


@override
int get hashCode => Object.hash(runtimeType,ratingValue,comment,createdAt);

@override
String toString() {
  return 'OrderRating(ratingValue: $ratingValue, comment: $comment, createdAt: $createdAt)';
}


}

/// @nodoc
abstract mixin class _$OrderRatingCopyWith<$Res> implements $OrderRatingCopyWith<$Res> {
  factory _$OrderRatingCopyWith(_OrderRating value, $Res Function(_OrderRating) _then) = __$OrderRatingCopyWithImpl;
@override @useResult
$Res call({
 int ratingValue, String? comment, DateTime createdAt
});




}
/// @nodoc
class __$OrderRatingCopyWithImpl<$Res>
    implements _$OrderRatingCopyWith<$Res> {
  __$OrderRatingCopyWithImpl(this._self, this._then);

  final _OrderRating _self;
  final $Res Function(_OrderRating) _then;

/// Create a copy of OrderRating
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? ratingValue = null,Object? comment = freezed,Object? createdAt = null,}) {
  return _then(_OrderRating(
ratingValue: null == ratingValue ? _self.ratingValue : ratingValue // ignore: cast_nullable_to_non_nullable
as int,comment: freezed == comment ? _self.comment : comment // ignore: cast_nullable_to_non_nullable
as String?,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,
  ));
}


}

/// @nodoc
mixin _$OrderItem {

 int? get productId; LocalizedText get productName; double get unitPrice; int get units; String? get pictureUrl; LocalizedText? get customizationsDescription; String? get specialInstructions;
/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderItemCopyWith<OrderItem> get copyWith => _$OrderItemCopyWithImpl<OrderItem>(this as OrderItem, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderItem&&(identical(other.productId, productId) || other.productId == productId)&&(identical(other.productName, productName) || other.productName == productName)&&(identical(other.unitPrice, unitPrice) || other.unitPrice == unitPrice)&&(identical(other.units, units) || other.units == units)&&(identical(other.pictureUrl, pictureUrl) || other.pictureUrl == pictureUrl)&&(identical(other.customizationsDescription, customizationsDescription) || other.customizationsDescription == customizationsDescription)&&(identical(other.specialInstructions, specialInstructions) || other.specialInstructions == specialInstructions));
}


@override
int get hashCode => Object.hash(runtimeType,productId,productName,unitPrice,units,pictureUrl,customizationsDescription,specialInstructions);

@override
String toString() {
  return 'OrderItem(productId: $productId, productName: $productName, unitPrice: $unitPrice, units: $units, pictureUrl: $pictureUrl, customizationsDescription: $customizationsDescription, specialInstructions: $specialInstructions)';
}


}

/// @nodoc
abstract mixin class $OrderItemCopyWith<$Res>  {
  factory $OrderItemCopyWith(OrderItem value, $Res Function(OrderItem) _then) = _$OrderItemCopyWithImpl;
@useResult
$Res call({
 int? productId, LocalizedText productName, double unitPrice, int units, String? pictureUrl, LocalizedText? customizationsDescription, String? specialInstructions
});


$LocalizedTextCopyWith<$Res> get productName;$LocalizedTextCopyWith<$Res>? get customizationsDescription;

}
/// @nodoc
class _$OrderItemCopyWithImpl<$Res>
    implements $OrderItemCopyWith<$Res> {
  _$OrderItemCopyWithImpl(this._self, this._then);

  final OrderItem _self;
  final $Res Function(OrderItem) _then;

/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? productId = freezed,Object? productName = null,Object? unitPrice = null,Object? units = null,Object? pictureUrl = freezed,Object? customizationsDescription = freezed,Object? specialInstructions = freezed,}) {
  return _then(_self.copyWith(
productId: freezed == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as int?,productName: null == productName ? _self.productName : productName // ignore: cast_nullable_to_non_nullable
as LocalizedText,unitPrice: null == unitPrice ? _self.unitPrice : unitPrice // ignore: cast_nullable_to_non_nullable
as double,units: null == units ? _self.units : units // ignore: cast_nullable_to_non_nullable
as int,pictureUrl: freezed == pictureUrl ? _self.pictureUrl : pictureUrl // ignore: cast_nullable_to_non_nullable
as String?,customizationsDescription: freezed == customizationsDescription ? _self.customizationsDescription : customizationsDescription // ignore: cast_nullable_to_non_nullable
as LocalizedText?,specialInstructions: freezed == specialInstructions ? _self.specialInstructions : specialInstructions // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}
/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get productName {
  
  return $LocalizedTextCopyWith<$Res>(_self.productName, (value) {
    return _then(_self.copyWith(productName: value));
  });
}/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get customizationsDescription {
    if (_self.customizationsDescription == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.customizationsDescription!, (value) {
    return _then(_self.copyWith(customizationsDescription: value));
  });
}
}


/// Adds pattern-matching-related methods to [OrderItem].
extension OrderItemPatterns on OrderItem {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderItem value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderItem() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderItem value)  $default,){
final _that = this;
switch (_that) {
case _OrderItem():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderItem value)?  $default,){
final _that = this;
switch (_that) {
case _OrderItem() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int? productId,  LocalizedText productName,  double unitPrice,  int units,  String? pictureUrl,  LocalizedText? customizationsDescription,  String? specialInstructions)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderItem() when $default != null:
return $default(_that.productId,_that.productName,_that.unitPrice,_that.units,_that.pictureUrl,_that.customizationsDescription,_that.specialInstructions);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int? productId,  LocalizedText productName,  double unitPrice,  int units,  String? pictureUrl,  LocalizedText? customizationsDescription,  String? specialInstructions)  $default,) {final _that = this;
switch (_that) {
case _OrderItem():
return $default(_that.productId,_that.productName,_that.unitPrice,_that.units,_that.pictureUrl,_that.customizationsDescription,_that.specialInstructions);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int? productId,  LocalizedText productName,  double unitPrice,  int units,  String? pictureUrl,  LocalizedText? customizationsDescription,  String? specialInstructions)?  $default,) {final _that = this;
switch (_that) {
case _OrderItem() when $default != null:
return $default(_that.productId,_that.productName,_that.unitPrice,_that.units,_that.pictureUrl,_that.customizationsDescription,_that.specialInstructions);case _:
  return null;

}
}

}

/// @nodoc


class _OrderItem extends OrderItem {
  const _OrderItem({this.productId, required this.productName, required this.unitPrice, required this.units, this.pictureUrl, this.customizationsDescription, this.specialInstructions}): super._();
  

@override final  int? productId;
@override final  LocalizedText productName;
@override final  double unitPrice;
@override final  int units;
@override final  String? pictureUrl;
@override final  LocalizedText? customizationsDescription;
@override final  String? specialInstructions;

/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderItemCopyWith<_OrderItem> get copyWith => __$OrderItemCopyWithImpl<_OrderItem>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderItem&&(identical(other.productId, productId) || other.productId == productId)&&(identical(other.productName, productName) || other.productName == productName)&&(identical(other.unitPrice, unitPrice) || other.unitPrice == unitPrice)&&(identical(other.units, units) || other.units == units)&&(identical(other.pictureUrl, pictureUrl) || other.pictureUrl == pictureUrl)&&(identical(other.customizationsDescription, customizationsDescription) || other.customizationsDescription == customizationsDescription)&&(identical(other.specialInstructions, specialInstructions) || other.specialInstructions == specialInstructions));
}


@override
int get hashCode => Object.hash(runtimeType,productId,productName,unitPrice,units,pictureUrl,customizationsDescription,specialInstructions);

@override
String toString() {
  return 'OrderItem(productId: $productId, productName: $productName, unitPrice: $unitPrice, units: $units, pictureUrl: $pictureUrl, customizationsDescription: $customizationsDescription, specialInstructions: $specialInstructions)';
}


}

/// @nodoc
abstract mixin class _$OrderItemCopyWith<$Res> implements $OrderItemCopyWith<$Res> {
  factory _$OrderItemCopyWith(_OrderItem value, $Res Function(_OrderItem) _then) = __$OrderItemCopyWithImpl;
@override @useResult
$Res call({
 int? productId, LocalizedText productName, double unitPrice, int units, String? pictureUrl, LocalizedText? customizationsDescription, String? specialInstructions
});


@override $LocalizedTextCopyWith<$Res> get productName;@override $LocalizedTextCopyWith<$Res>? get customizationsDescription;

}
/// @nodoc
class __$OrderItemCopyWithImpl<$Res>
    implements _$OrderItemCopyWith<$Res> {
  __$OrderItemCopyWithImpl(this._self, this._then);

  final _OrderItem _self;
  final $Res Function(_OrderItem) _then;

/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? productId = freezed,Object? productName = null,Object? unitPrice = null,Object? units = null,Object? pictureUrl = freezed,Object? customizationsDescription = freezed,Object? specialInstructions = freezed,}) {
  return _then(_OrderItem(
productId: freezed == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as int?,productName: null == productName ? _self.productName : productName // ignore: cast_nullable_to_non_nullable
as LocalizedText,unitPrice: null == unitPrice ? _self.unitPrice : unitPrice // ignore: cast_nullable_to_non_nullable
as double,units: null == units ? _self.units : units // ignore: cast_nullable_to_non_nullable
as int,pictureUrl: freezed == pictureUrl ? _self.pictureUrl : pictureUrl // ignore: cast_nullable_to_non_nullable
as String?,customizationsDescription: freezed == customizationsDescription ? _self.customizationsDescription : customizationsDescription // ignore: cast_nullable_to_non_nullable
as LocalizedText?,specialInstructions: freezed == specialInstructions ? _self.specialInstructions : specialInstructions // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get productName {
  
  return $LocalizedTextCopyWith<$Res>(_self.productName, (value) {
    return _then(_self.copyWith(productName: value));
  });
}/// Create a copy of OrderItem
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get customizationsDescription {
    if (_self.customizationsDescription == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.customizationsDescription!, (value) {
    return _then(_self.copyWith(customizationsDescription: value));
  });
}
}

/// @nodoc
mixin _$PlatformOrder {

/// "Talabat"
 String get name; String get code; String? get shortCode; PlatformExpedition get expedition; DateTime? get riderPickupAt; DateTime? get dueAt; String? get deliveryAddress; bool get paidOnline; double? get collectFromCustomer;/// The platform cancelled it
 DateTime? get cancelledAt;
/// Create a copy of PlatformOrder
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$PlatformOrderCopyWith<PlatformOrder> get copyWith => _$PlatformOrderCopyWithImpl<PlatformOrder>(this as PlatformOrder, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is PlatformOrder&&(identical(other.name, name) || other.name == name)&&(identical(other.code, code) || other.code == code)&&(identical(other.shortCode, shortCode) || other.shortCode == shortCode)&&(identical(other.expedition, expedition) || other.expedition == expedition)&&(identical(other.riderPickupAt, riderPickupAt) || other.riderPickupAt == riderPickupAt)&&(identical(other.dueAt, dueAt) || other.dueAt == dueAt)&&(identical(other.deliveryAddress, deliveryAddress) || other.deliveryAddress == deliveryAddress)&&(identical(other.paidOnline, paidOnline) || other.paidOnline == paidOnline)&&(identical(other.collectFromCustomer, collectFromCustomer) || other.collectFromCustomer == collectFromCustomer)&&(identical(other.cancelledAt, cancelledAt) || other.cancelledAt == cancelledAt));
}


@override
int get hashCode => Object.hash(runtimeType,name,code,shortCode,expedition,riderPickupAt,dueAt,deliveryAddress,paidOnline,collectFromCustomer,cancelledAt);

@override
String toString() {
  return 'PlatformOrder(name: $name, code: $code, shortCode: $shortCode, expedition: $expedition, riderPickupAt: $riderPickupAt, dueAt: $dueAt, deliveryAddress: $deliveryAddress, paidOnline: $paidOnline, collectFromCustomer: $collectFromCustomer, cancelledAt: $cancelledAt)';
}


}

/// @nodoc
abstract mixin class $PlatformOrderCopyWith<$Res>  {
  factory $PlatformOrderCopyWith(PlatformOrder value, $Res Function(PlatformOrder) _then) = _$PlatformOrderCopyWithImpl;
@useResult
$Res call({
 String name, String code, String? shortCode, PlatformExpedition expedition, DateTime? riderPickupAt, DateTime? dueAt, String? deliveryAddress, bool paidOnline, double? collectFromCustomer, DateTime? cancelledAt
});




}
/// @nodoc
class _$PlatformOrderCopyWithImpl<$Res>
    implements $PlatformOrderCopyWith<$Res> {
  _$PlatformOrderCopyWithImpl(this._self, this._then);

  final PlatformOrder _self;
  final $Res Function(PlatformOrder) _then;

/// Create a copy of PlatformOrder
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? name = null,Object? code = null,Object? shortCode = freezed,Object? expedition = null,Object? riderPickupAt = freezed,Object? dueAt = freezed,Object? deliveryAddress = freezed,Object? paidOnline = null,Object? collectFromCustomer = freezed,Object? cancelledAt = freezed,}) {
  return _then(_self.copyWith(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,code: null == code ? _self.code : code // ignore: cast_nullable_to_non_nullable
as String,shortCode: freezed == shortCode ? _self.shortCode : shortCode // ignore: cast_nullable_to_non_nullable
as String?,expedition: null == expedition ? _self.expedition : expedition // ignore: cast_nullable_to_non_nullable
as PlatformExpedition,riderPickupAt: freezed == riderPickupAt ? _self.riderPickupAt : riderPickupAt // ignore: cast_nullable_to_non_nullable
as DateTime?,dueAt: freezed == dueAt ? _self.dueAt : dueAt // ignore: cast_nullable_to_non_nullable
as DateTime?,deliveryAddress: freezed == deliveryAddress ? _self.deliveryAddress : deliveryAddress // ignore: cast_nullable_to_non_nullable
as String?,paidOnline: null == paidOnline ? _self.paidOnline : paidOnline // ignore: cast_nullable_to_non_nullable
as bool,collectFromCustomer: freezed == collectFromCustomer ? _self.collectFromCustomer : collectFromCustomer // ignore: cast_nullable_to_non_nullable
as double?,cancelledAt: freezed == cancelledAt ? _self.cancelledAt : cancelledAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}

}


/// Adds pattern-matching-related methods to [PlatformOrder].
extension PlatformOrderPatterns on PlatformOrder {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _PlatformOrder value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _PlatformOrder() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _PlatformOrder value)  $default,){
final _that = this;
switch (_that) {
case _PlatformOrder():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _PlatformOrder value)?  $default,){
final _that = this;
switch (_that) {
case _PlatformOrder() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String name,  String code,  String? shortCode,  PlatformExpedition expedition,  DateTime? riderPickupAt,  DateTime? dueAt,  String? deliveryAddress,  bool paidOnline,  double? collectFromCustomer,  DateTime? cancelledAt)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _PlatformOrder() when $default != null:
return $default(_that.name,_that.code,_that.shortCode,_that.expedition,_that.riderPickupAt,_that.dueAt,_that.deliveryAddress,_that.paidOnline,_that.collectFromCustomer,_that.cancelledAt);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String name,  String code,  String? shortCode,  PlatformExpedition expedition,  DateTime? riderPickupAt,  DateTime? dueAt,  String? deliveryAddress,  bool paidOnline,  double? collectFromCustomer,  DateTime? cancelledAt)  $default,) {final _that = this;
switch (_that) {
case _PlatformOrder():
return $default(_that.name,_that.code,_that.shortCode,_that.expedition,_that.riderPickupAt,_that.dueAt,_that.deliveryAddress,_that.paidOnline,_that.collectFromCustomer,_that.cancelledAt);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String name,  String code,  String? shortCode,  PlatformExpedition expedition,  DateTime? riderPickupAt,  DateTime? dueAt,  String? deliveryAddress,  bool paidOnline,  double? collectFromCustomer,  DateTime? cancelledAt)?  $default,) {final _that = this;
switch (_that) {
case _PlatformOrder() when $default != null:
return $default(_that.name,_that.code,_that.shortCode,_that.expedition,_that.riderPickupAt,_that.dueAt,_that.deliveryAddress,_that.paidOnline,_that.collectFromCustomer,_that.cancelledAt);case _:
  return null;

}
}

}

/// @nodoc


class _PlatformOrder extends PlatformOrder {
  const _PlatformOrder({required this.name, required this.code, this.shortCode, required this.expedition, this.riderPickupAt, this.dueAt, this.deliveryAddress, this.paidOnline = false, this.collectFromCustomer, this.cancelledAt}): super._();
  

/// "Talabat"
@override final  String name;
@override final  String code;
@override final  String? shortCode;
@override final  PlatformExpedition expedition;
@override final  DateTime? riderPickupAt;
@override final  DateTime? dueAt;
@override final  String? deliveryAddress;
@override@JsonKey() final  bool paidOnline;
@override final  double? collectFromCustomer;
/// The platform cancelled it
@override final  DateTime? cancelledAt;

/// Create a copy of PlatformOrder
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$PlatformOrderCopyWith<_PlatformOrder> get copyWith => __$PlatformOrderCopyWithImpl<_PlatformOrder>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _PlatformOrder&&(identical(other.name, name) || other.name == name)&&(identical(other.code, code) || other.code == code)&&(identical(other.shortCode, shortCode) || other.shortCode == shortCode)&&(identical(other.expedition, expedition) || other.expedition == expedition)&&(identical(other.riderPickupAt, riderPickupAt) || other.riderPickupAt == riderPickupAt)&&(identical(other.dueAt, dueAt) || other.dueAt == dueAt)&&(identical(other.deliveryAddress, deliveryAddress) || other.deliveryAddress == deliveryAddress)&&(identical(other.paidOnline, paidOnline) || other.paidOnline == paidOnline)&&(identical(other.collectFromCustomer, collectFromCustomer) || other.collectFromCustomer == collectFromCustomer)&&(identical(other.cancelledAt, cancelledAt) || other.cancelledAt == cancelledAt));
}


@override
int get hashCode => Object.hash(runtimeType,name,code,shortCode,expedition,riderPickupAt,dueAt,deliveryAddress,paidOnline,collectFromCustomer,cancelledAt);

@override
String toString() {
  return 'PlatformOrder(name: $name, code: $code, shortCode: $shortCode, expedition: $expedition, riderPickupAt: $riderPickupAt, dueAt: $dueAt, deliveryAddress: $deliveryAddress, paidOnline: $paidOnline, collectFromCustomer: $collectFromCustomer, cancelledAt: $cancelledAt)';
}


}

/// @nodoc
abstract mixin class _$PlatformOrderCopyWith<$Res> implements $PlatformOrderCopyWith<$Res> {
  factory _$PlatformOrderCopyWith(_PlatformOrder value, $Res Function(_PlatformOrder) _then) = __$PlatformOrderCopyWithImpl;
@override @useResult
$Res call({
 String name, String code, String? shortCode, PlatformExpedition expedition, DateTime? riderPickupAt, DateTime? dueAt, String? deliveryAddress, bool paidOnline, double? collectFromCustomer, DateTime? cancelledAt
});




}
/// @nodoc
class __$PlatformOrderCopyWithImpl<$Res>
    implements _$PlatformOrderCopyWith<$Res> {
  __$PlatformOrderCopyWithImpl(this._self, this._then);

  final _PlatformOrder _self;
  final $Res Function(_PlatformOrder) _then;

/// Create a copy of PlatformOrder
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? name = null,Object? code = null,Object? shortCode = freezed,Object? expedition = null,Object? riderPickupAt = freezed,Object? dueAt = freezed,Object? deliveryAddress = freezed,Object? paidOnline = null,Object? collectFromCustomer = freezed,Object? cancelledAt = freezed,}) {
  return _then(_PlatformOrder(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,code: null == code ? _self.code : code // ignore: cast_nullable_to_non_nullable
as String,shortCode: freezed == shortCode ? _self.shortCode : shortCode // ignore: cast_nullable_to_non_nullable
as String?,expedition: null == expedition ? _self.expedition : expedition // ignore: cast_nullable_to_non_nullable
as PlatformExpedition,riderPickupAt: freezed == riderPickupAt ? _self.riderPickupAt : riderPickupAt // ignore: cast_nullable_to_non_nullable
as DateTime?,dueAt: freezed == dueAt ? _self.dueAt : dueAt // ignore: cast_nullable_to_non_nullable
as DateTime?,deliveryAddress: freezed == deliveryAddress ? _self.deliveryAddress : deliveryAddress // ignore: cast_nullable_to_non_nullable
as String?,paidOnline: null == paidOnline ? _self.paidOnline : paidOnline // ignore: cast_nullable_to_non_nullable
as bool,collectFromCustomer: freezed == collectFromCustomer ? _self.collectFromCustomer : collectFromCustomer // ignore: cast_nullable_to_non_nullable
as double?,cancelledAt: freezed == cancelledAt ? _self.cancelledAt : cancelledAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}


}

/// @nodoc
mixin _$Order {

 int get id; String? get userId; String? get userName; DateTime get date; OrderStatus get status; String? get description; String? get customerNote; double get total; int get pointsToRedeem; double get loyaltyDiscount;/// The promo code redeemed on this order, and what it took off (already inside [total]); null
/// and zero when none applied
 String? get promoCode; double get promoDiscount; List<OrderItem> get items;/// The rating given, when the summary carries one
 int? get ratingValue; OrderRating? get rating;/// The stay whose bill the order joins, when a clock is running for the customer
 int? get sessionId;/// The Spaces place the order is for; a counter order has none
 int? get placeId; PlaceKind? get placeKind; LocalizedText? get placeName; String? get guestName; String? get guestPhone; String? get source;/// On the pending queue, for a guest order: how many of this device's orders the till has
/// confirmed at this branch before. Zero is a first-timer; null is an account holder.
 int? get guestOrdersBefore;/// A delivery platform's details; null on every other order
 PlatformOrder? get platform;/// The business's own delivery; null on every order eaten in or collected
 OrderDelivery? get delivery;/// Whether the food was made, as far as Ordering can tell (the kitchen marked it ready, or it
/// left with a rider): what the till's "waste it or back to stock?" starts from
 bool get wasPrepared;/// The till's receipt, projected by Ordering: null while the bill is open
 DateTime? get paidAt; int? get receiptNumber;/// "Cash", "Card", "InstaPay", "Account" (the customer's tab) or "Mixed"
 String? get paidWith; double get refundedAmount;/// The open bill was voided; it will never be paid
 DateTime? get voidedAt;/// The Sales ticket the order landed on: what the receipt opens
 int? get ticketId;/// Paid ahead online, rather than at the door or the counter
 bool get paysOnline;/// When its payment ahead came in; null while it waits for it
 DateTime? get paidOnlineAt;/// By when it must be paid ahead, while it waits
 DateTime? get paymentDueBy;
/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderCopyWith<Order> get copyWith => _$OrderCopyWithImpl<Order>(this as Order, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Order&&(identical(other.id, id) || other.id == id)&&(identical(other.userId, userId) || other.userId == userId)&&(identical(other.userName, userName) || other.userName == userName)&&(identical(other.date, date) || other.date == date)&&(identical(other.status, status) || other.status == status)&&(identical(other.description, description) || other.description == description)&&(identical(other.customerNote, customerNote) || other.customerNote == customerNote)&&(identical(other.total, total) || other.total == total)&&(identical(other.pointsToRedeem, pointsToRedeem) || other.pointsToRedeem == pointsToRedeem)&&(identical(other.loyaltyDiscount, loyaltyDiscount) || other.loyaltyDiscount == loyaltyDiscount)&&(identical(other.promoCode, promoCode) || other.promoCode == promoCode)&&(identical(other.promoDiscount, promoDiscount) || other.promoDiscount == promoDiscount)&&const DeepCollectionEquality().equals(other.items, items)&&(identical(other.ratingValue, ratingValue) || other.ratingValue == ratingValue)&&(identical(other.rating, rating) || other.rating == rating)&&(identical(other.sessionId, sessionId) || other.sessionId == sessionId)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.guestName, guestName) || other.guestName == guestName)&&(identical(other.guestPhone, guestPhone) || other.guestPhone == guestPhone)&&(identical(other.source, source) || other.source == source)&&(identical(other.guestOrdersBefore, guestOrdersBefore) || other.guestOrdersBefore == guestOrdersBefore)&&(identical(other.platform, platform) || other.platform == platform)&&(identical(other.delivery, delivery) || other.delivery == delivery)&&(identical(other.wasPrepared, wasPrepared) || other.wasPrepared == wasPrepared)&&(identical(other.paidAt, paidAt) || other.paidAt == paidAt)&&(identical(other.receiptNumber, receiptNumber) || other.receiptNumber == receiptNumber)&&(identical(other.paidWith, paidWith) || other.paidWith == paidWith)&&(identical(other.refundedAmount, refundedAmount) || other.refundedAmount == refundedAmount)&&(identical(other.voidedAt, voidedAt) || other.voidedAt == voidedAt)&&(identical(other.ticketId, ticketId) || other.ticketId == ticketId)&&(identical(other.paysOnline, paysOnline) || other.paysOnline == paysOnline)&&(identical(other.paidOnlineAt, paidOnlineAt) || other.paidOnlineAt == paidOnlineAt)&&(identical(other.paymentDueBy, paymentDueBy) || other.paymentDueBy == paymentDueBy));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,userId,userName,date,status,description,customerNote,total,pointsToRedeem,loyaltyDiscount,promoCode,promoDiscount,const DeepCollectionEquality().hash(items),ratingValue,rating,sessionId,placeId,placeKind,placeName,guestName,guestPhone,source,guestOrdersBefore,platform,delivery,wasPrepared,paidAt,receiptNumber,paidWith,refundedAmount,voidedAt,ticketId,paysOnline,paidOnlineAt,paymentDueBy]);

@override
String toString() {
  return 'Order(id: $id, userId: $userId, userName: $userName, date: $date, status: $status, description: $description, customerNote: $customerNote, total: $total, pointsToRedeem: $pointsToRedeem, loyaltyDiscount: $loyaltyDiscount, promoCode: $promoCode, promoDiscount: $promoDiscount, items: $items, ratingValue: $ratingValue, rating: $rating, sessionId: $sessionId, placeId: $placeId, placeKind: $placeKind, placeName: $placeName, guestName: $guestName, guestPhone: $guestPhone, source: $source, guestOrdersBefore: $guestOrdersBefore, platform: $platform, delivery: $delivery, wasPrepared: $wasPrepared, paidAt: $paidAt, receiptNumber: $receiptNumber, paidWith: $paidWith, refundedAmount: $refundedAmount, voidedAt: $voidedAt, ticketId: $ticketId, paysOnline: $paysOnline, paidOnlineAt: $paidOnlineAt, paymentDueBy: $paymentDueBy)';
}


}

/// @nodoc
abstract mixin class $OrderCopyWith<$Res>  {
  factory $OrderCopyWith(Order value, $Res Function(Order) _then) = _$OrderCopyWithImpl;
@useResult
$Res call({
 int id, String? userId, String? userName, DateTime date, OrderStatus status, String? description, String? customerNote, double total, int pointsToRedeem, double loyaltyDiscount, String? promoCode, double promoDiscount, List<OrderItem> items, int? ratingValue, OrderRating? rating, int? sessionId, int? placeId, PlaceKind? placeKind, LocalizedText? placeName, String? guestName, String? guestPhone, String? source, int? guestOrdersBefore, PlatformOrder? platform, OrderDelivery? delivery, bool wasPrepared, DateTime? paidAt, int? receiptNumber, String? paidWith, double refundedAmount, DateTime? voidedAt, int? ticketId, bool paysOnline, DateTime? paidOnlineAt, DateTime? paymentDueBy
});


$OrderRatingCopyWith<$Res>? get rating;$LocalizedTextCopyWith<$Res>? get placeName;$PlatformOrderCopyWith<$Res>? get platform;$OrderDeliveryCopyWith<$Res>? get delivery;

}
/// @nodoc
class _$OrderCopyWithImpl<$Res>
    implements $OrderCopyWith<$Res> {
  _$OrderCopyWithImpl(this._self, this._then);

  final Order _self;
  final $Res Function(Order) _then;

/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? userId = freezed,Object? userName = freezed,Object? date = null,Object? status = null,Object? description = freezed,Object? customerNote = freezed,Object? total = null,Object? pointsToRedeem = null,Object? loyaltyDiscount = null,Object? promoCode = freezed,Object? promoDiscount = null,Object? items = null,Object? ratingValue = freezed,Object? rating = freezed,Object? sessionId = freezed,Object? placeId = freezed,Object? placeKind = freezed,Object? placeName = freezed,Object? guestName = freezed,Object? guestPhone = freezed,Object? source = freezed,Object? guestOrdersBefore = freezed,Object? platform = freezed,Object? delivery = freezed,Object? wasPrepared = null,Object? paidAt = freezed,Object? receiptNumber = freezed,Object? paidWith = freezed,Object? refundedAmount = null,Object? voidedAt = freezed,Object? ticketId = freezed,Object? paysOnline = null,Object? paidOnlineAt = freezed,Object? paymentDueBy = freezed,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,userId: freezed == userId ? _self.userId : userId // ignore: cast_nullable_to_non_nullable
as String?,userName: freezed == userName ? _self.userName : userName // ignore: cast_nullable_to_non_nullable
as String?,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as OrderStatus,description: freezed == description ? _self.description : description // ignore: cast_nullable_to_non_nullable
as String?,customerNote: freezed == customerNote ? _self.customerNote : customerNote // ignore: cast_nullable_to_non_nullable
as String?,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as double,pointsToRedeem: null == pointsToRedeem ? _self.pointsToRedeem : pointsToRedeem // ignore: cast_nullable_to_non_nullable
as int,loyaltyDiscount: null == loyaltyDiscount ? _self.loyaltyDiscount : loyaltyDiscount // ignore: cast_nullable_to_non_nullable
as double,promoCode: freezed == promoCode ? _self.promoCode : promoCode // ignore: cast_nullable_to_non_nullable
as String?,promoDiscount: null == promoDiscount ? _self.promoDiscount : promoDiscount // ignore: cast_nullable_to_non_nullable
as double,items: null == items ? _self.items : items // ignore: cast_nullable_to_non_nullable
as List<OrderItem>,ratingValue: freezed == ratingValue ? _self.ratingValue : ratingValue // ignore: cast_nullable_to_non_nullable
as int?,rating: freezed == rating ? _self.rating : rating // ignore: cast_nullable_to_non_nullable
as OrderRating?,sessionId: freezed == sessionId ? _self.sessionId : sessionId // ignore: cast_nullable_to_non_nullable
as int?,placeId: freezed == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int?,placeKind: freezed == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind?,placeName: freezed == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,guestName: freezed == guestName ? _self.guestName : guestName // ignore: cast_nullable_to_non_nullable
as String?,guestPhone: freezed == guestPhone ? _self.guestPhone : guestPhone // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as String?,guestOrdersBefore: freezed == guestOrdersBefore ? _self.guestOrdersBefore : guestOrdersBefore // ignore: cast_nullable_to_non_nullable
as int?,platform: freezed == platform ? _self.platform : platform // ignore: cast_nullable_to_non_nullable
as PlatformOrder?,delivery: freezed == delivery ? _self.delivery : delivery // ignore: cast_nullable_to_non_nullable
as OrderDelivery?,wasPrepared: null == wasPrepared ? _self.wasPrepared : wasPrepared // ignore: cast_nullable_to_non_nullable
as bool,paidAt: freezed == paidAt ? _self.paidAt : paidAt // ignore: cast_nullable_to_non_nullable
as DateTime?,receiptNumber: freezed == receiptNumber ? _self.receiptNumber : receiptNumber // ignore: cast_nullable_to_non_nullable
as int?,paidWith: freezed == paidWith ? _self.paidWith : paidWith // ignore: cast_nullable_to_non_nullable
as String?,refundedAmount: null == refundedAmount ? _self.refundedAmount : refundedAmount // ignore: cast_nullable_to_non_nullable
as double,voidedAt: freezed == voidedAt ? _self.voidedAt : voidedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,ticketId: freezed == ticketId ? _self.ticketId : ticketId // ignore: cast_nullable_to_non_nullable
as int?,paysOnline: null == paysOnline ? _self.paysOnline : paysOnline // ignore: cast_nullable_to_non_nullable
as bool,paidOnlineAt: freezed == paidOnlineAt ? _self.paidOnlineAt : paidOnlineAt // ignore: cast_nullable_to_non_nullable
as DateTime?,paymentDueBy: freezed == paymentDueBy ? _self.paymentDueBy : paymentDueBy // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}
/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderRatingCopyWith<$Res>? get rating {
    if (_self.rating == null) {
    return null;
  }

  return $OrderRatingCopyWith<$Res>(_self.rating!, (value) {
    return _then(_self.copyWith(rating: value));
  });
}/// Create a copy of Order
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
}/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$PlatformOrderCopyWith<$Res>? get platform {
    if (_self.platform == null) {
    return null;
  }

  return $PlatformOrderCopyWith<$Res>(_self.platform!, (value) {
    return _then(_self.copyWith(platform: value));
  });
}/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderDeliveryCopyWith<$Res>? get delivery {
    if (_self.delivery == null) {
    return null;
  }

  return $OrderDeliveryCopyWith<$Res>(_self.delivery!, (value) {
    return _then(_self.copyWith(delivery: value));
  });
}
}


/// Adds pattern-matching-related methods to [Order].
extension OrderPatterns on Order {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Order value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Order() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Order value)  $default,){
final _that = this;
switch (_that) {
case _Order():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Order value)?  $default,){
final _that = this;
switch (_that) {
case _Order() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  String? userId,  String? userName,  DateTime date,  OrderStatus status,  String? description,  String? customerNote,  double total,  int pointsToRedeem,  double loyaltyDiscount,  String? promoCode,  double promoDiscount,  List<OrderItem> items,  int? ratingValue,  OrderRating? rating,  int? sessionId,  int? placeId,  PlaceKind? placeKind,  LocalizedText? placeName,  String? guestName,  String? guestPhone,  String? source,  int? guestOrdersBefore,  PlatformOrder? platform,  OrderDelivery? delivery,  bool wasPrepared,  DateTime? paidAt,  int? receiptNumber,  String? paidWith,  double refundedAmount,  DateTime? voidedAt,  int? ticketId,  bool paysOnline,  DateTime? paidOnlineAt,  DateTime? paymentDueBy)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Order() when $default != null:
return $default(_that.id,_that.userId,_that.userName,_that.date,_that.status,_that.description,_that.customerNote,_that.total,_that.pointsToRedeem,_that.loyaltyDiscount,_that.promoCode,_that.promoDiscount,_that.items,_that.ratingValue,_that.rating,_that.sessionId,_that.placeId,_that.placeKind,_that.placeName,_that.guestName,_that.guestPhone,_that.source,_that.guestOrdersBefore,_that.platform,_that.delivery,_that.wasPrepared,_that.paidAt,_that.receiptNumber,_that.paidWith,_that.refundedAmount,_that.voidedAt,_that.ticketId,_that.paysOnline,_that.paidOnlineAt,_that.paymentDueBy);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  String? userId,  String? userName,  DateTime date,  OrderStatus status,  String? description,  String? customerNote,  double total,  int pointsToRedeem,  double loyaltyDiscount,  String? promoCode,  double promoDiscount,  List<OrderItem> items,  int? ratingValue,  OrderRating? rating,  int? sessionId,  int? placeId,  PlaceKind? placeKind,  LocalizedText? placeName,  String? guestName,  String? guestPhone,  String? source,  int? guestOrdersBefore,  PlatformOrder? platform,  OrderDelivery? delivery,  bool wasPrepared,  DateTime? paidAt,  int? receiptNumber,  String? paidWith,  double refundedAmount,  DateTime? voidedAt,  int? ticketId,  bool paysOnline,  DateTime? paidOnlineAt,  DateTime? paymentDueBy)  $default,) {final _that = this;
switch (_that) {
case _Order():
return $default(_that.id,_that.userId,_that.userName,_that.date,_that.status,_that.description,_that.customerNote,_that.total,_that.pointsToRedeem,_that.loyaltyDiscount,_that.promoCode,_that.promoDiscount,_that.items,_that.ratingValue,_that.rating,_that.sessionId,_that.placeId,_that.placeKind,_that.placeName,_that.guestName,_that.guestPhone,_that.source,_that.guestOrdersBefore,_that.platform,_that.delivery,_that.wasPrepared,_that.paidAt,_that.receiptNumber,_that.paidWith,_that.refundedAmount,_that.voidedAt,_that.ticketId,_that.paysOnline,_that.paidOnlineAt,_that.paymentDueBy);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  String? userId,  String? userName,  DateTime date,  OrderStatus status,  String? description,  String? customerNote,  double total,  int pointsToRedeem,  double loyaltyDiscount,  String? promoCode,  double promoDiscount,  List<OrderItem> items,  int? ratingValue,  OrderRating? rating,  int? sessionId,  int? placeId,  PlaceKind? placeKind,  LocalizedText? placeName,  String? guestName,  String? guestPhone,  String? source,  int? guestOrdersBefore,  PlatformOrder? platform,  OrderDelivery? delivery,  bool wasPrepared,  DateTime? paidAt,  int? receiptNumber,  String? paidWith,  double refundedAmount,  DateTime? voidedAt,  int? ticketId,  bool paysOnline,  DateTime? paidOnlineAt,  DateTime? paymentDueBy)?  $default,) {final _that = this;
switch (_that) {
case _Order() when $default != null:
return $default(_that.id,_that.userId,_that.userName,_that.date,_that.status,_that.description,_that.customerNote,_that.total,_that.pointsToRedeem,_that.loyaltyDiscount,_that.promoCode,_that.promoDiscount,_that.items,_that.ratingValue,_that.rating,_that.sessionId,_that.placeId,_that.placeKind,_that.placeName,_that.guestName,_that.guestPhone,_that.source,_that.guestOrdersBefore,_that.platform,_that.delivery,_that.wasPrepared,_that.paidAt,_that.receiptNumber,_that.paidWith,_that.refundedAmount,_that.voidedAt,_that.ticketId,_that.paysOnline,_that.paidOnlineAt,_that.paymentDueBy);case _:
  return null;

}
}

}

/// @nodoc


class _Order extends Order {
  const _Order({required this.id, this.userId, this.userName, required this.date, required this.status, this.description, this.customerNote, required this.total, this.pointsToRedeem = 0, this.loyaltyDiscount = 0, this.promoCode, this.promoDiscount = 0, final  List<OrderItem> items = const [], this.ratingValue, this.rating, this.sessionId, this.placeId, this.placeKind, this.placeName, this.guestName, this.guestPhone, this.source, this.guestOrdersBefore, this.platform, this.delivery, this.wasPrepared = false, this.paidAt, this.receiptNumber, this.paidWith, this.refundedAmount = 0, this.voidedAt, this.ticketId, this.paysOnline = false, this.paidOnlineAt, this.paymentDueBy}): _items = items,super._();
  

@override final  int id;
@override final  String? userId;
@override final  String? userName;
@override final  DateTime date;
@override final  OrderStatus status;
@override final  String? description;
@override final  String? customerNote;
@override final  double total;
@override@JsonKey() final  int pointsToRedeem;
@override@JsonKey() final  double loyaltyDiscount;
/// The promo code redeemed on this order, and what it took off (already inside [total]); null
/// and zero when none applied
@override final  String? promoCode;
@override@JsonKey() final  double promoDiscount;
 final  List<OrderItem> _items;
@override@JsonKey() List<OrderItem> get items {
  if (_items is EqualUnmodifiableListView) return _items;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_items);
}

/// The rating given, when the summary carries one
@override final  int? ratingValue;
@override final  OrderRating? rating;
/// The stay whose bill the order joins, when a clock is running for the customer
@override final  int? sessionId;
/// The Spaces place the order is for; a counter order has none
@override final  int? placeId;
@override final  PlaceKind? placeKind;
@override final  LocalizedText? placeName;
@override final  String? guestName;
@override final  String? guestPhone;
@override final  String? source;
/// On the pending queue, for a guest order: how many of this device's orders the till has
/// confirmed at this branch before. Zero is a first-timer; null is an account holder.
@override final  int? guestOrdersBefore;
/// A delivery platform's details; null on every other order
@override final  PlatformOrder? platform;
/// The business's own delivery; null on every order eaten in or collected
@override final  OrderDelivery? delivery;
/// Whether the food was made, as far as Ordering can tell (the kitchen marked it ready, or it
/// left with a rider): what the till's "waste it or back to stock?" starts from
@override@JsonKey() final  bool wasPrepared;
/// The till's receipt, projected by Ordering: null while the bill is open
@override final  DateTime? paidAt;
@override final  int? receiptNumber;
/// "Cash", "Card", "InstaPay", "Account" (the customer's tab) or "Mixed"
@override final  String? paidWith;
@override@JsonKey() final  double refundedAmount;
/// The open bill was voided; it will never be paid
@override final  DateTime? voidedAt;
/// The Sales ticket the order landed on: what the receipt opens
@override final  int? ticketId;
/// Paid ahead online, rather than at the door or the counter
@override@JsonKey() final  bool paysOnline;
/// When its payment ahead came in; null while it waits for it
@override final  DateTime? paidOnlineAt;
/// By when it must be paid ahead, while it waits
@override final  DateTime? paymentDueBy;

/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderCopyWith<_Order> get copyWith => __$OrderCopyWithImpl<_Order>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _Order&&(identical(other.id, id) || other.id == id)&&(identical(other.userId, userId) || other.userId == userId)&&(identical(other.userName, userName) || other.userName == userName)&&(identical(other.date, date) || other.date == date)&&(identical(other.status, status) || other.status == status)&&(identical(other.description, description) || other.description == description)&&(identical(other.customerNote, customerNote) || other.customerNote == customerNote)&&(identical(other.total, total) || other.total == total)&&(identical(other.pointsToRedeem, pointsToRedeem) || other.pointsToRedeem == pointsToRedeem)&&(identical(other.loyaltyDiscount, loyaltyDiscount) || other.loyaltyDiscount == loyaltyDiscount)&&(identical(other.promoCode, promoCode) || other.promoCode == promoCode)&&(identical(other.promoDiscount, promoDiscount) || other.promoDiscount == promoDiscount)&&const DeepCollectionEquality().equals(other._items, _items)&&(identical(other.ratingValue, ratingValue) || other.ratingValue == ratingValue)&&(identical(other.rating, rating) || other.rating == rating)&&(identical(other.sessionId, sessionId) || other.sessionId == sessionId)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.guestName, guestName) || other.guestName == guestName)&&(identical(other.guestPhone, guestPhone) || other.guestPhone == guestPhone)&&(identical(other.source, source) || other.source == source)&&(identical(other.guestOrdersBefore, guestOrdersBefore) || other.guestOrdersBefore == guestOrdersBefore)&&(identical(other.platform, platform) || other.platform == platform)&&(identical(other.delivery, delivery) || other.delivery == delivery)&&(identical(other.wasPrepared, wasPrepared) || other.wasPrepared == wasPrepared)&&(identical(other.paidAt, paidAt) || other.paidAt == paidAt)&&(identical(other.receiptNumber, receiptNumber) || other.receiptNumber == receiptNumber)&&(identical(other.paidWith, paidWith) || other.paidWith == paidWith)&&(identical(other.refundedAmount, refundedAmount) || other.refundedAmount == refundedAmount)&&(identical(other.voidedAt, voidedAt) || other.voidedAt == voidedAt)&&(identical(other.ticketId, ticketId) || other.ticketId == ticketId)&&(identical(other.paysOnline, paysOnline) || other.paysOnline == paysOnline)&&(identical(other.paidOnlineAt, paidOnlineAt) || other.paidOnlineAt == paidOnlineAt)&&(identical(other.paymentDueBy, paymentDueBy) || other.paymentDueBy == paymentDueBy));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,userId,userName,date,status,description,customerNote,total,pointsToRedeem,loyaltyDiscount,promoCode,promoDiscount,const DeepCollectionEquality().hash(_items),ratingValue,rating,sessionId,placeId,placeKind,placeName,guestName,guestPhone,source,guestOrdersBefore,platform,delivery,wasPrepared,paidAt,receiptNumber,paidWith,refundedAmount,voidedAt,ticketId,paysOnline,paidOnlineAt,paymentDueBy]);

@override
String toString() {
  return 'Order(id: $id, userId: $userId, userName: $userName, date: $date, status: $status, description: $description, customerNote: $customerNote, total: $total, pointsToRedeem: $pointsToRedeem, loyaltyDiscount: $loyaltyDiscount, promoCode: $promoCode, promoDiscount: $promoDiscount, items: $items, ratingValue: $ratingValue, rating: $rating, sessionId: $sessionId, placeId: $placeId, placeKind: $placeKind, placeName: $placeName, guestName: $guestName, guestPhone: $guestPhone, source: $source, guestOrdersBefore: $guestOrdersBefore, platform: $platform, delivery: $delivery, wasPrepared: $wasPrepared, paidAt: $paidAt, receiptNumber: $receiptNumber, paidWith: $paidWith, refundedAmount: $refundedAmount, voidedAt: $voidedAt, ticketId: $ticketId, paysOnline: $paysOnline, paidOnlineAt: $paidOnlineAt, paymentDueBy: $paymentDueBy)';
}


}

/// @nodoc
abstract mixin class _$OrderCopyWith<$Res> implements $OrderCopyWith<$Res> {
  factory _$OrderCopyWith(_Order value, $Res Function(_Order) _then) = __$OrderCopyWithImpl;
@override @useResult
$Res call({
 int id, String? userId, String? userName, DateTime date, OrderStatus status, String? description, String? customerNote, double total, int pointsToRedeem, double loyaltyDiscount, String? promoCode, double promoDiscount, List<OrderItem> items, int? ratingValue, OrderRating? rating, int? sessionId, int? placeId, PlaceKind? placeKind, LocalizedText? placeName, String? guestName, String? guestPhone, String? source, int? guestOrdersBefore, PlatformOrder? platform, OrderDelivery? delivery, bool wasPrepared, DateTime? paidAt, int? receiptNumber, String? paidWith, double refundedAmount, DateTime? voidedAt, int? ticketId, bool paysOnline, DateTime? paidOnlineAt, DateTime? paymentDueBy
});


@override $OrderRatingCopyWith<$Res>? get rating;@override $LocalizedTextCopyWith<$Res>? get placeName;@override $PlatformOrderCopyWith<$Res>? get platform;@override $OrderDeliveryCopyWith<$Res>? get delivery;

}
/// @nodoc
class __$OrderCopyWithImpl<$Res>
    implements _$OrderCopyWith<$Res> {
  __$OrderCopyWithImpl(this._self, this._then);

  final _Order _self;
  final $Res Function(_Order) _then;

/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? userId = freezed,Object? userName = freezed,Object? date = null,Object? status = null,Object? description = freezed,Object? customerNote = freezed,Object? total = null,Object? pointsToRedeem = null,Object? loyaltyDiscount = null,Object? promoCode = freezed,Object? promoDiscount = null,Object? items = null,Object? ratingValue = freezed,Object? rating = freezed,Object? sessionId = freezed,Object? placeId = freezed,Object? placeKind = freezed,Object? placeName = freezed,Object? guestName = freezed,Object? guestPhone = freezed,Object? source = freezed,Object? guestOrdersBefore = freezed,Object? platform = freezed,Object? delivery = freezed,Object? wasPrepared = null,Object? paidAt = freezed,Object? receiptNumber = freezed,Object? paidWith = freezed,Object? refundedAmount = null,Object? voidedAt = freezed,Object? ticketId = freezed,Object? paysOnline = null,Object? paidOnlineAt = freezed,Object? paymentDueBy = freezed,}) {
  return _then(_Order(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,userId: freezed == userId ? _self.userId : userId // ignore: cast_nullable_to_non_nullable
as String?,userName: freezed == userName ? _self.userName : userName // ignore: cast_nullable_to_non_nullable
as String?,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as OrderStatus,description: freezed == description ? _self.description : description // ignore: cast_nullable_to_non_nullable
as String?,customerNote: freezed == customerNote ? _self.customerNote : customerNote // ignore: cast_nullable_to_non_nullable
as String?,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as double,pointsToRedeem: null == pointsToRedeem ? _self.pointsToRedeem : pointsToRedeem // ignore: cast_nullable_to_non_nullable
as int,loyaltyDiscount: null == loyaltyDiscount ? _self.loyaltyDiscount : loyaltyDiscount // ignore: cast_nullable_to_non_nullable
as double,promoCode: freezed == promoCode ? _self.promoCode : promoCode // ignore: cast_nullable_to_non_nullable
as String?,promoDiscount: null == promoDiscount ? _self.promoDiscount : promoDiscount // ignore: cast_nullable_to_non_nullable
as double,items: null == items ? _self._items : items // ignore: cast_nullable_to_non_nullable
as List<OrderItem>,ratingValue: freezed == ratingValue ? _self.ratingValue : ratingValue // ignore: cast_nullable_to_non_nullable
as int?,rating: freezed == rating ? _self.rating : rating // ignore: cast_nullable_to_non_nullable
as OrderRating?,sessionId: freezed == sessionId ? _self.sessionId : sessionId // ignore: cast_nullable_to_non_nullable
as int?,placeId: freezed == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int?,placeKind: freezed == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind?,placeName: freezed == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,guestName: freezed == guestName ? _self.guestName : guestName // ignore: cast_nullable_to_non_nullable
as String?,guestPhone: freezed == guestPhone ? _self.guestPhone : guestPhone // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as String?,guestOrdersBefore: freezed == guestOrdersBefore ? _self.guestOrdersBefore : guestOrdersBefore // ignore: cast_nullable_to_non_nullable
as int?,platform: freezed == platform ? _self.platform : platform // ignore: cast_nullable_to_non_nullable
as PlatformOrder?,delivery: freezed == delivery ? _self.delivery : delivery // ignore: cast_nullable_to_non_nullable
as OrderDelivery?,wasPrepared: null == wasPrepared ? _self.wasPrepared : wasPrepared // ignore: cast_nullable_to_non_nullable
as bool,paidAt: freezed == paidAt ? _self.paidAt : paidAt // ignore: cast_nullable_to_non_nullable
as DateTime?,receiptNumber: freezed == receiptNumber ? _self.receiptNumber : receiptNumber // ignore: cast_nullable_to_non_nullable
as int?,paidWith: freezed == paidWith ? _self.paidWith : paidWith // ignore: cast_nullable_to_non_nullable
as String?,refundedAmount: null == refundedAmount ? _self.refundedAmount : refundedAmount // ignore: cast_nullable_to_non_nullable
as double,voidedAt: freezed == voidedAt ? _self.voidedAt : voidedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,ticketId: freezed == ticketId ? _self.ticketId : ticketId // ignore: cast_nullable_to_non_nullable
as int?,paysOnline: null == paysOnline ? _self.paysOnline : paysOnline // ignore: cast_nullable_to_non_nullable
as bool,paidOnlineAt: freezed == paidOnlineAt ? _self.paidOnlineAt : paidOnlineAt // ignore: cast_nullable_to_non_nullable
as DateTime?,paymentDueBy: freezed == paymentDueBy ? _self.paymentDueBy : paymentDueBy // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}

/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderRatingCopyWith<$Res>? get rating {
    if (_self.rating == null) {
    return null;
  }

  return $OrderRatingCopyWith<$Res>(_self.rating!, (value) {
    return _then(_self.copyWith(rating: value));
  });
}/// Create a copy of Order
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
}/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$PlatformOrderCopyWith<$Res>? get platform {
    if (_self.platform == null) {
    return null;
  }

  return $PlatformOrderCopyWith<$Res>(_self.platform!, (value) {
    return _then(_self.copyWith(platform: value));
  });
}/// Create a copy of Order
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderDeliveryCopyWith<$Res>? get delivery {
    if (_self.delivery == null) {
    return null;
  }

  return $OrderDeliveryCopyWith<$Res>(_self.delivery!, (value) {
    return _then(_self.copyWith(delivery: value));
  });
}
}

// dart format on
