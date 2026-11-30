// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'delivery_line.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$DeliveryLine {

 LocalizedText get name; int get units; LocalizedText? get options; String? get instructions;
/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$DeliveryLineCopyWith<DeliveryLine> get copyWith => _$DeliveryLineCopyWithImpl<DeliveryLine>(this as DeliveryLine, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is DeliveryLine&&(identical(other.name, name) || other.name == name)&&(identical(other.units, units) || other.units == units)&&(identical(other.options, options) || other.options == options)&&(identical(other.instructions, instructions) || other.instructions == instructions));
}


@override
int get hashCode => Object.hash(runtimeType,name,units,options,instructions);

@override
String toString() {
  return 'DeliveryLine(name: $name, units: $units, options: $options, instructions: $instructions)';
}


}

/// @nodoc
abstract mixin class $DeliveryLineCopyWith<$Res>  {
  factory $DeliveryLineCopyWith(DeliveryLine value, $Res Function(DeliveryLine) _then) = _$DeliveryLineCopyWithImpl;
@useResult
$Res call({
 LocalizedText name, int units, LocalizedText? options, String? instructions
});


$LocalizedTextCopyWith<$Res> get name;$LocalizedTextCopyWith<$Res>? get options;

}
/// @nodoc
class _$DeliveryLineCopyWithImpl<$Res>
    implements $DeliveryLineCopyWith<$Res> {
  _$DeliveryLineCopyWithImpl(this._self, this._then);

  final DeliveryLine _self;
  final $Res Function(DeliveryLine) _then;

/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? name = null,Object? units = null,Object? options = freezed,Object? instructions = freezed,}) {
  return _then(_self.copyWith(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,units: null == units ? _self.units : units // ignore: cast_nullable_to_non_nullable
as int,options: freezed == options ? _self.options : options // ignore: cast_nullable_to_non_nullable
as LocalizedText?,instructions: freezed == instructions ? _self.instructions : instructions // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}
/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get options {
    if (_self.options == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.options!, (value) {
    return _then(_self.copyWith(options: value));
  });
}
}


/// Adds pattern-matching-related methods to [DeliveryLine].
extension DeliveryLinePatterns on DeliveryLine {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _DeliveryLine value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _DeliveryLine() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _DeliveryLine value)  $default,){
final _that = this;
switch (_that) {
case _DeliveryLine():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _DeliveryLine value)?  $default,){
final _that = this;
switch (_that) {
case _DeliveryLine() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( LocalizedText name,  int units,  LocalizedText? options,  String? instructions)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _DeliveryLine() when $default != null:
return $default(_that.name,_that.units,_that.options,_that.instructions);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( LocalizedText name,  int units,  LocalizedText? options,  String? instructions)  $default,) {final _that = this;
switch (_that) {
case _DeliveryLine():
return $default(_that.name,_that.units,_that.options,_that.instructions);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( LocalizedText name,  int units,  LocalizedText? options,  String? instructions)?  $default,) {final _that = this;
switch (_that) {
case _DeliveryLine() when $default != null:
return $default(_that.name,_that.units,_that.options,_that.instructions);case _:
  return null;

}
}

}

/// @nodoc


class _DeliveryLine extends DeliveryLine {
  const _DeliveryLine({required this.name, required this.units, this.options, this.instructions}): super._();
  

@override final  LocalizedText name;
@override final  int units;
@override final  LocalizedText? options;
@override final  String? instructions;

/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$DeliveryLineCopyWith<_DeliveryLine> get copyWith => __$DeliveryLineCopyWithImpl<_DeliveryLine>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _DeliveryLine&&(identical(other.name, name) || other.name == name)&&(identical(other.units, units) || other.units == units)&&(identical(other.options, options) || other.options == options)&&(identical(other.instructions, instructions) || other.instructions == instructions));
}


@override
int get hashCode => Object.hash(runtimeType,name,units,options,instructions);

@override
String toString() {
  return 'DeliveryLine(name: $name, units: $units, options: $options, instructions: $instructions)';
}


}

/// @nodoc
abstract mixin class _$DeliveryLineCopyWith<$Res> implements $DeliveryLineCopyWith<$Res> {
  factory _$DeliveryLineCopyWith(_DeliveryLine value, $Res Function(_DeliveryLine) _then) = __$DeliveryLineCopyWithImpl;
@override @useResult
$Res call({
 LocalizedText name, int units, LocalizedText? options, String? instructions
});


@override $LocalizedTextCopyWith<$Res> get name;@override $LocalizedTextCopyWith<$Res>? get options;

}
/// @nodoc
class __$DeliveryLineCopyWithImpl<$Res>
    implements _$DeliveryLineCopyWith<$Res> {
  __$DeliveryLineCopyWithImpl(this._self, this._then);

  final _DeliveryLine _self;
  final $Res Function(_DeliveryLine) _then;

/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? name = null,Object? units = null,Object? options = freezed,Object? instructions = freezed,}) {
  return _then(_DeliveryLine(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,units: null == units ? _self.units : units // ignore: cast_nullable_to_non_nullable
as int,options: freezed == options ? _self.options : options // ignore: cast_nullable_to_non_nullable
as LocalizedText?,instructions: freezed == instructions ? _self.instructions : instructions // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}/// Create a copy of DeliveryLine
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get options {
    if (_self.options == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.options!, (value) {
    return _then(_self.copyWith(options: value));
  });
}
}

// dart format on
