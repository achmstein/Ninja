// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'rate_option.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$RateOption {

 String get code; LocalizedText get name; double get hourlyRate;
/// Create a copy of RateOption
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$RateOptionCopyWith<RateOption> get copyWith => _$RateOptionCopyWithImpl<RateOption>(this as RateOption, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is RateOption&&(identical(other.code, code) || other.code == code)&&(identical(other.name, name) || other.name == name)&&(identical(other.hourlyRate, hourlyRate) || other.hourlyRate == hourlyRate));
}


@override
int get hashCode => Object.hash(runtimeType,code,name,hourlyRate);

@override
String toString() {
  return 'RateOption(code: $code, name: $name, hourlyRate: $hourlyRate)';
}


}

/// @nodoc
abstract mixin class $RateOptionCopyWith<$Res>  {
  factory $RateOptionCopyWith(RateOption value, $Res Function(RateOption) _then) = _$RateOptionCopyWithImpl;
@useResult
$Res call({
 String code, LocalizedText name, double hourlyRate
});


$LocalizedTextCopyWith<$Res> get name;

}
/// @nodoc
class _$RateOptionCopyWithImpl<$Res>
    implements $RateOptionCopyWith<$Res> {
  _$RateOptionCopyWithImpl(this._self, this._then);

  final RateOption _self;
  final $Res Function(RateOption) _then;

/// Create a copy of RateOption
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? code = null,Object? name = null,Object? hourlyRate = null,}) {
  return _then(_self.copyWith(
code: null == code ? _self.code : code // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,hourlyRate: null == hourlyRate ? _self.hourlyRate : hourlyRate // ignore: cast_nullable_to_non_nullable
as double,
  ));
}
/// Create a copy of RateOption
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get name {
  
  return $LocalizedTextCopyWith<$Res>(_self.name, (value) {
    return _then(_self.copyWith(name: value));
  });
}
}


/// Adds pattern-matching-related methods to [RateOption].
extension RateOptionPatterns on RateOption {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _RateOption value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _RateOption() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _RateOption value)  $default,){
final _that = this;
switch (_that) {
case _RateOption():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _RateOption value)?  $default,){
final _that = this;
switch (_that) {
case _RateOption() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String code,  LocalizedText name,  double hourlyRate)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _RateOption() when $default != null:
return $default(_that.code,_that.name,_that.hourlyRate);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String code,  LocalizedText name,  double hourlyRate)  $default,) {final _that = this;
switch (_that) {
case _RateOption():
return $default(_that.code,_that.name,_that.hourlyRate);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String code,  LocalizedText name,  double hourlyRate)?  $default,) {final _that = this;
switch (_that) {
case _RateOption() when $default != null:
return $default(_that.code,_that.name,_that.hourlyRate);case _:
  return null;

}
}

}

/// @nodoc


class _RateOption extends RateOption {
  const _RateOption({required this.code, required this.name, required this.hourlyRate}): super._();
  

@override final  String code;
@override final  LocalizedText name;
@override final  double hourlyRate;

/// Create a copy of RateOption
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$RateOptionCopyWith<_RateOption> get copyWith => __$RateOptionCopyWithImpl<_RateOption>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _RateOption&&(identical(other.code, code) || other.code == code)&&(identical(other.name, name) || other.name == name)&&(identical(other.hourlyRate, hourlyRate) || other.hourlyRate == hourlyRate));
}


@override
int get hashCode => Object.hash(runtimeType,code,name,hourlyRate);

@override
String toString() {
  return 'RateOption(code: $code, name: $name, hourlyRate: $hourlyRate)';
}


}

/// @nodoc
abstract mixin class _$RateOptionCopyWith<$Res> implements $RateOptionCopyWith<$Res> {
  factory _$RateOptionCopyWith(_RateOption value, $Res Function(_RateOption) _then) = __$RateOptionCopyWithImpl;
@override @useResult
$Res call({
 String code, LocalizedText name, double hourlyRate
});


@override $LocalizedTextCopyWith<$Res> get name;

}
/// @nodoc
class __$RateOptionCopyWithImpl<$Res>
    implements _$RateOptionCopyWith<$Res> {
  __$RateOptionCopyWithImpl(this._self, this._then);

  final _RateOption _self;
  final $Res Function(_RateOption) _then;

/// Create a copy of RateOption
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? code = null,Object? name = null,Object? hourlyRate = null,}) {
  return _then(_RateOption(
code: null == code ? _self.code : code // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as LocalizedText,hourlyRate: null == hourlyRate ? _self.hourlyRate : hourlyRate // ignore: cast_nullable_to_non_nullable
as double,
  ));
}

/// Create a copy of RateOption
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
