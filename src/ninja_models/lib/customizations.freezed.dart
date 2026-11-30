// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'customizations.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$ItemCustomization {

 int get id; LocalizedText get name; bool get isRequired; bool get allowMultiple; int get displayOrder; List<CustomizationOption> get options;
/// Create a copy of ItemCustomization
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$ItemCustomizationCopyWith<ItemCustomization> get copyWith => _$ItemCustomizationCopyWithImpl<ItemCustomization>(this as ItemCustomization, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is ItemCustomization&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.isRequired, isRequired) || other.isRequired == isRequired)&&(identical(other.allowMultiple, allowMultiple) || other.allowMultiple == allowMultiple)&&(identical(other.displayOrder, displayOrder) || other.displayOrder == displayOrder)&&const DeepCollectionEquality().equals(other.options, options));
}


@override
int get hashCode => Object.hash(runtimeType,id,name,isRequired,allowMultiple,displayOrder,const DeepCollectionEquality().hash(options));

@override
String toString() {
  return 'ItemCustomization(id: $id, name: $name, isRequired: $isRequired, allowMultiple: $allowMultiple, displayOrder: $displayOrder, options: $options)';
}


}

/// @nodoc
abstract mixin class $ItemCustomizationCopyWith<$Res>  {
  factory $ItemCustomizationCopyWith(ItemCustomization value, $Res Function(ItemCustomization) _then) = _$ItemCustomizationCopyWithImpl;
@useResult
$Res call({
 int id, LocalizedText name, bool isRequired, bool allowMultiple, int displayOrder, List<CustomizationOption> options
});


$LocalizedTextCopyWith<$Res> get name;

}
/// @nodoc
class _$ItemCustomizationCopyWithImpl<$Res>
    implements $ItemCustomizationCopyWith<$Res> {
  _$ItemCustomizationCopyWithImpl(this._self, this._then);

  final ItemCustomization _self;
  final $Res Function(ItemCustomization) _then;

/// Create a copy of ItemCustomization
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? name = null,Object? isRequired = null,Object? allowMultiple = null,Object? displayOrder = null,Object? options = null,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,isRequired: null == isRequired ? _self.isRequired : isRequired // ignore: cast_nullable_to_non_nullable
as bool,allowMultiple: null == allowMultiple ? _self.allowMultiple : allowMultiple // ignore: cast_nullable_to_non_nullable
as bool,displayOrder: null == displayOrder ? _self.displayOrder : displayOrder // ignore: cast_nullable_to_non_nullable
as int,options: null == options ? _self.options : options // ignore: cast_nullable_to_non_nullable
as List<CustomizationOption>,
  ));
}
/// Create a copy of ItemCustomization
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}
}


/// Adds pattern-matching-related methods to [ItemCustomization].
extension ItemCustomizationPatterns on ItemCustomization {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _ItemCustomization value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _ItemCustomization() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _ItemCustomization value)  $default,){
final _that = this;
switch (_that) {
case _ItemCustomization():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _ItemCustomization value)?  $default,){
final _that = this;
switch (_that) {
case _ItemCustomization() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  LocalizedText name,  bool isRequired,  bool allowMultiple,  int displayOrder,  List<CustomizationOption> options)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _ItemCustomization() when $default != null:
return $default(_that.id,_that.name,_that.isRequired,_that.allowMultiple,_that.displayOrder,_that.options);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  LocalizedText name,  bool isRequired,  bool allowMultiple,  int displayOrder,  List<CustomizationOption> options)  $default,) {final _that = this;
switch (_that) {
case _ItemCustomization():
return $default(_that.id,_that.name,_that.isRequired,_that.allowMultiple,_that.displayOrder,_that.options);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  LocalizedText name,  bool isRequired,  bool allowMultiple,  int displayOrder,  List<CustomizationOption> options)?  $default,) {final _that = this;
switch (_that) {
case _ItemCustomization() when $default != null:
return $default(_that.id,_that.name,_that.isRequired,_that.allowMultiple,_that.displayOrder,_that.options);case _:
  return null;

}
}

}

/// @nodoc


class _ItemCustomization extends ItemCustomization {
  const _ItemCustomization({required this.id, required this.name, this.isRequired = false, this.allowMultiple = false, this.displayOrder = 0, final  List<CustomizationOption> options = const []}): _options = options,super._();
  

@override final  int id;
@override final  LocalizedText name;
@override@JsonKey() final  bool isRequired;
@override@JsonKey() final  bool allowMultiple;
@override@JsonKey() final  int displayOrder;
 final  List<CustomizationOption> _options;
@override@JsonKey() List<CustomizationOption> get options {
  if (_options is EqualUnmodifiableListView) return _options;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_options);
}


/// Create a copy of ItemCustomization
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$ItemCustomizationCopyWith<_ItemCustomization> get copyWith => __$ItemCustomizationCopyWithImpl<_ItemCustomization>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _ItemCustomization&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.isRequired, isRequired) || other.isRequired == isRequired)&&(identical(other.allowMultiple, allowMultiple) || other.allowMultiple == allowMultiple)&&(identical(other.displayOrder, displayOrder) || other.displayOrder == displayOrder)&&const DeepCollectionEquality().equals(other._options, _options));
}


@override
int get hashCode => Object.hash(runtimeType,id,name,isRequired,allowMultiple,displayOrder,const DeepCollectionEquality().hash(_options));

@override
String toString() {
  return 'ItemCustomization(id: $id, name: $name, isRequired: $isRequired, allowMultiple: $allowMultiple, displayOrder: $displayOrder, options: $options)';
}


}

/// @nodoc
abstract mixin class _$ItemCustomizationCopyWith<$Res> implements $ItemCustomizationCopyWith<$Res> {
  factory _$ItemCustomizationCopyWith(_ItemCustomization value, $Res Function(_ItemCustomization) _then) = __$ItemCustomizationCopyWithImpl;
@override @useResult
$Res call({
 int id, LocalizedText name, bool isRequired, bool allowMultiple, int displayOrder, List<CustomizationOption> options
});


@override $LocalizedTextCopyWith<$Res> get name;

}
/// @nodoc
class __$ItemCustomizationCopyWithImpl<$Res>
    implements _$ItemCustomizationCopyWith<$Res> {
  __$ItemCustomizationCopyWithImpl(this._self, this._then);

  final _ItemCustomization _self;
  final $Res Function(_ItemCustomization) _then;

/// Create a copy of ItemCustomization
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? name = null,Object? isRequired = null,Object? allowMultiple = null,Object? displayOrder = null,Object? options = null,}) {
  return _then(_ItemCustomization(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,isRequired: null == isRequired ? _self.isRequired : isRequired // ignore: cast_nullable_to_non_nullable
as bool,allowMultiple: null == allowMultiple ? _self.allowMultiple : allowMultiple // ignore: cast_nullable_to_non_nullable
as bool,displayOrder: null == displayOrder ? _self.displayOrder : displayOrder // ignore: cast_nullable_to_non_nullable
as int,options: null == options ? _self._options : options // ignore: cast_nullable_to_non_nullable
as List<CustomizationOption>,
  ));
}

/// Create a copy of ItemCustomization
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}
}

/// @nodoc
mixin _$CustomizationOption {

 int get id; LocalizedText get name; double get priceAdjustment; bool get isDefault; int get displayOrder;/// Inventory marked this option sold out at the branch; it is shown but cannot be picked
 bool get isOutOfStock;
/// Create a copy of CustomizationOption
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CustomizationOptionCopyWith<CustomizationOption> get copyWith => _$CustomizationOptionCopyWithImpl<CustomizationOption>(this as CustomizationOption, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CustomizationOption&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.priceAdjustment, priceAdjustment) || other.priceAdjustment == priceAdjustment)&&(identical(other.isDefault, isDefault) || other.isDefault == isDefault)&&(identical(other.displayOrder, displayOrder) || other.displayOrder == displayOrder)&&(identical(other.isOutOfStock, isOutOfStock) || other.isOutOfStock == isOutOfStock));
}


@override
int get hashCode => Object.hash(runtimeType,id,name,priceAdjustment,isDefault,displayOrder,isOutOfStock);

@override
String toString() {
  return 'CustomizationOption(id: $id, name: $name, priceAdjustment: $priceAdjustment, isDefault: $isDefault, displayOrder: $displayOrder, isOutOfStock: $isOutOfStock)';
}


}

/// @nodoc
abstract mixin class $CustomizationOptionCopyWith<$Res>  {
  factory $CustomizationOptionCopyWith(CustomizationOption value, $Res Function(CustomizationOption) _then) = _$CustomizationOptionCopyWithImpl;
@useResult
$Res call({
 int id, LocalizedText name, double priceAdjustment, bool isDefault, int displayOrder, bool isOutOfStock
});


$LocalizedTextCopyWith<$Res> get name;

}
/// @nodoc
class _$CustomizationOptionCopyWithImpl<$Res>
    implements $CustomizationOptionCopyWith<$Res> {
  _$CustomizationOptionCopyWithImpl(this._self, this._then);

  final CustomizationOption _self;
  final $Res Function(CustomizationOption) _then;

/// Create a copy of CustomizationOption
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? name = null,Object? priceAdjustment = null,Object? isDefault = null,Object? displayOrder = null,Object? isOutOfStock = null,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,priceAdjustment: null == priceAdjustment ? _self.priceAdjustment : priceAdjustment // ignore: cast_nullable_to_non_nullable
as double,isDefault: null == isDefault ? _self.isDefault : isDefault // ignore: cast_nullable_to_non_nullable
as bool,displayOrder: null == displayOrder ? _self.displayOrder : displayOrder // ignore: cast_nullable_to_non_nullable
as int,isOutOfStock: null == isOutOfStock ? _self.isOutOfStock : isOutOfStock // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}
/// Create a copy of CustomizationOption
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}
}


/// Adds pattern-matching-related methods to [CustomizationOption].
extension CustomizationOptionPatterns on CustomizationOption {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CustomizationOption value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CustomizationOption() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CustomizationOption value)  $default,){
final _that = this;
switch (_that) {
case _CustomizationOption():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CustomizationOption value)?  $default,){
final _that = this;
switch (_that) {
case _CustomizationOption() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  LocalizedText name,  double priceAdjustment,  bool isDefault,  int displayOrder,  bool isOutOfStock)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CustomizationOption() when $default != null:
return $default(_that.id,_that.name,_that.priceAdjustment,_that.isDefault,_that.displayOrder,_that.isOutOfStock);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  LocalizedText name,  double priceAdjustment,  bool isDefault,  int displayOrder,  bool isOutOfStock)  $default,) {final _that = this;
switch (_that) {
case _CustomizationOption():
return $default(_that.id,_that.name,_that.priceAdjustment,_that.isDefault,_that.displayOrder,_that.isOutOfStock);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  LocalizedText name,  double priceAdjustment,  bool isDefault,  int displayOrder,  bool isOutOfStock)?  $default,) {final _that = this;
switch (_that) {
case _CustomizationOption() when $default != null:
return $default(_that.id,_that.name,_that.priceAdjustment,_that.isDefault,_that.displayOrder,_that.isOutOfStock);case _:
  return null;

}
}

}

/// @nodoc


class _CustomizationOption extends CustomizationOption {
  const _CustomizationOption({required this.id, required this.name, this.priceAdjustment = 0, this.isDefault = false, this.displayOrder = 0, this.isOutOfStock = false}): super._();
  

@override final  int id;
@override final  LocalizedText name;
@override@JsonKey() final  double priceAdjustment;
@override@JsonKey() final  bool isDefault;
@override@JsonKey() final  int displayOrder;
/// Inventory marked this option sold out at the branch; it is shown but cannot be picked
@override@JsonKey() final  bool isOutOfStock;

/// Create a copy of CustomizationOption
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CustomizationOptionCopyWith<_CustomizationOption> get copyWith => __$CustomizationOptionCopyWithImpl<_CustomizationOption>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _CustomizationOption&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.priceAdjustment, priceAdjustment) || other.priceAdjustment == priceAdjustment)&&(identical(other.isDefault, isDefault) || other.isDefault == isDefault)&&(identical(other.displayOrder, displayOrder) || other.displayOrder == displayOrder)&&(identical(other.isOutOfStock, isOutOfStock) || other.isOutOfStock == isOutOfStock));
}


@override
int get hashCode => Object.hash(runtimeType,id,name,priceAdjustment,isDefault,displayOrder,isOutOfStock);

@override
String toString() {
  return 'CustomizationOption(id: $id, name: $name, priceAdjustment: $priceAdjustment, isDefault: $isDefault, displayOrder: $displayOrder, isOutOfStock: $isOutOfStock)';
}


}

/// @nodoc
abstract mixin class _$CustomizationOptionCopyWith<$Res> implements $CustomizationOptionCopyWith<$Res> {
  factory _$CustomizationOptionCopyWith(_CustomizationOption value, $Res Function(_CustomizationOption) _then) = __$CustomizationOptionCopyWithImpl;
@override @useResult
$Res call({
 int id, LocalizedText name, double priceAdjustment, bool isDefault, int displayOrder, bool isOutOfStock
});


@override $LocalizedTextCopyWith<$Res> get name;

}
/// @nodoc
class __$CustomizationOptionCopyWithImpl<$Res>
    implements _$CustomizationOptionCopyWith<$Res> {
  __$CustomizationOptionCopyWithImpl(this._self, this._then);

  final _CustomizationOption _self;
  final $Res Function(_CustomizationOption) _then;

/// Create a copy of CustomizationOption
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? name = null,Object? priceAdjustment = null,Object? isDefault = null,Object? displayOrder = null,Object? isOutOfStock = null,}) {
  return _then(_CustomizationOption(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,priceAdjustment: null == priceAdjustment ? _self.priceAdjustment : priceAdjustment // ignore: cast_nullable_to_non_nullable
as double,isDefault: null == isDefault ? _self.isDefault : isDefault // ignore: cast_nullable_to_non_nullable
as bool,displayOrder: null == displayOrder ? _self.displayOrder : displayOrder // ignore: cast_nullable_to_non_nullable
as int,isOutOfStock: null == isOutOfStock ? _self.isOutOfStock : isOutOfStock // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}

/// Create a copy of CustomizationOption
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}
}

// dart format on
