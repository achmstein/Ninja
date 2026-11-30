// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'stays.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// dart format off
T _$identity<T>(T value) => value;
/// @nodoc
mixin _$StayMember {

 String get customerId; String? get customerName; DateTime get joinedAt;/// "Owner" or "Member"
 String get role;
/// Create a copy of StayMember
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$StayMemberCopyWith<StayMember> get copyWith => _$StayMemberCopyWithImpl<StayMember>(this as StayMember, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is StayMember&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.joinedAt, joinedAt) || other.joinedAt == joinedAt)&&(identical(other.role, role) || other.role == role));
}


@override
int get hashCode => Object.hash(runtimeType,customerId,customerName,joinedAt,role);

@override
String toString() {
  return 'StayMember(customerId: $customerId, customerName: $customerName, joinedAt: $joinedAt, role: $role)';
}


}

/// @nodoc
abstract mixin class $StayMemberCopyWith<$Res>  {
  factory $StayMemberCopyWith(StayMember value, $Res Function(StayMember) _then) = _$StayMemberCopyWithImpl;
@useResult
$Res call({
 String customerId, String? customerName, DateTime joinedAt, String role
});




}
/// @nodoc
class _$StayMemberCopyWithImpl<$Res>
    implements $StayMemberCopyWith<$Res> {
  _$StayMemberCopyWithImpl(this._self, this._then);

  final StayMember _self;
  final $Res Function(StayMember) _then;

/// Create a copy of StayMember
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? customerId = null,Object? customerName = freezed,Object? joinedAt = null,Object? role = null,}) {
  return _then(_self.copyWith(
customerId: null == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,joinedAt: null == joinedAt ? _self.joinedAt : joinedAt // ignore: cast_nullable_to_non_nullable
as DateTime,role: null == role ? _self.role : role // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [StayMember].
extension StayMemberPatterns on StayMember {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _StayMember value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _StayMember() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _StayMember value)  $default,){
final _that = this;
switch (_that) {
case _StayMember():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _StayMember value)?  $default,){
final _that = this;
switch (_that) {
case _StayMember() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String customerId,  String? customerName,  DateTime joinedAt,  String role)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _StayMember() when $default != null:
return $default(_that.customerId,_that.customerName,_that.joinedAt,_that.role);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String customerId,  String? customerName,  DateTime joinedAt,  String role)  $default,) {final _that = this;
switch (_that) {
case _StayMember():
return $default(_that.customerId,_that.customerName,_that.joinedAt,_that.role);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String customerId,  String? customerName,  DateTime joinedAt,  String role)?  $default,) {final _that = this;
switch (_that) {
case _StayMember() when $default != null:
return $default(_that.customerId,_that.customerName,_that.joinedAt,_that.role);case _:
  return null;

}
}

}

/// @nodoc


class _StayMember extends StayMember {
  const _StayMember({required this.customerId, this.customerName, required this.joinedAt, required this.role}): super._();
  

@override final  String customerId;
@override final  String? customerName;
@override final  DateTime joinedAt;
/// "Owner" or "Member"
@override final  String role;

/// Create a copy of StayMember
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$StayMemberCopyWith<_StayMember> get copyWith => __$StayMemberCopyWithImpl<_StayMember>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _StayMember&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.joinedAt, joinedAt) || other.joinedAt == joinedAt)&&(identical(other.role, role) || other.role == role));
}


@override
int get hashCode => Object.hash(runtimeType,customerId,customerName,joinedAt,role);

@override
String toString() {
  return 'StayMember(customerId: $customerId, customerName: $customerName, joinedAt: $joinedAt, role: $role)';
}


}

/// @nodoc
abstract mixin class _$StayMemberCopyWith<$Res> implements $StayMemberCopyWith<$Res> {
  factory _$StayMemberCopyWith(_StayMember value, $Res Function(_StayMember) _then) = __$StayMemberCopyWithImpl;
@override @useResult
$Res call({
 String customerId, String? customerName, DateTime joinedAt, String role
});




}
/// @nodoc
class __$StayMemberCopyWithImpl<$Res>
    implements _$StayMemberCopyWith<$Res> {
  __$StayMemberCopyWithImpl(this._self, this._then);

  final _StayMember _self;
  final $Res Function(_StayMember) _then;

/// Create a copy of StayMember
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? customerId = null,Object? customerName = freezed,Object? joinedAt = null,Object? role = null,}) {
  return _then(_StayMember(
customerId: null == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,joinedAt: null == joinedAt ? _self.joinedAt : joinedAt // ignore: cast_nullable_to_non_nullable
as DateTime,role: null == role ? _self.role : role // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

/// @nodoc
mixin _$StaySegment {

 String get optionCode; LocalizedText get optionName; double get hourlyRate; DateTime get startTime; DateTime? get endTime;
/// Create a copy of StaySegment
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$StaySegmentCopyWith<StaySegment> get copyWith => _$StaySegmentCopyWithImpl<StaySegment>(this as StaySegment, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is StaySegment&&(identical(other.optionCode, optionCode) || other.optionCode == optionCode)&&(identical(other.optionName, optionName) || other.optionName == optionName)&&(identical(other.hourlyRate, hourlyRate) || other.hourlyRate == hourlyRate)&&(identical(other.startTime, startTime) || other.startTime == startTime)&&(identical(other.endTime, endTime) || other.endTime == endTime));
}


@override
int get hashCode => Object.hash(runtimeType,optionCode,optionName,hourlyRate,startTime,endTime);

@override
String toString() {
  return 'StaySegment(optionCode: $optionCode, optionName: $optionName, hourlyRate: $hourlyRate, startTime: $startTime, endTime: $endTime)';
}


}

/// @nodoc
abstract mixin class $StaySegmentCopyWith<$Res>  {
  factory $StaySegmentCopyWith(StaySegment value, $Res Function(StaySegment) _then) = _$StaySegmentCopyWithImpl;
@useResult
$Res call({
 String optionCode, LocalizedText optionName, double hourlyRate, DateTime startTime, DateTime? endTime
});


$LocalizedTextCopyWith<$Res> get optionName;

}
/// @nodoc
class _$StaySegmentCopyWithImpl<$Res>
    implements $StaySegmentCopyWith<$Res> {
  _$StaySegmentCopyWithImpl(this._self, this._then);

  final StaySegment _self;
  final $Res Function(StaySegment) _then;

/// Create a copy of StaySegment
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? optionCode = null,Object? optionName = null,Object? hourlyRate = null,Object? startTime = null,Object? endTime = freezed,}) {
  return _then(_self.copyWith(
optionCode: null == optionCode ? _self.optionCode : optionCode // ignore: cast_nullable_to_non_nullable
as String,optionName: null == optionName ? _self.optionName : optionName // ignore: cast_nullable_to_non_nullable
as LocalizedText,hourlyRate: null == hourlyRate ? _self.hourlyRate : hourlyRate // ignore: cast_nullable_to_non_nullable
as double,startTime: null == startTime ? _self.startTime : startTime // ignore: cast_nullable_to_non_nullable
as DateTime,endTime: freezed == endTime ? _self.endTime : endTime // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}
/// Create a copy of StaySegment
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get optionName {
  
  return $LocalizedTextCopyWith<$Res>(_self.optionName, (value) {
    return _then(_self.copyWith(optionName: value));
  });
}
}


/// Adds pattern-matching-related methods to [StaySegment].
extension StaySegmentPatterns on StaySegment {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _StaySegment value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _StaySegment() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _StaySegment value)  $default,){
final _that = this;
switch (_that) {
case _StaySegment():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _StaySegment value)?  $default,){
final _that = this;
switch (_that) {
case _StaySegment() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String optionCode,  LocalizedText optionName,  double hourlyRate,  DateTime startTime,  DateTime? endTime)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _StaySegment() when $default != null:
return $default(_that.optionCode,_that.optionName,_that.hourlyRate,_that.startTime,_that.endTime);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String optionCode,  LocalizedText optionName,  double hourlyRate,  DateTime startTime,  DateTime? endTime)  $default,) {final _that = this;
switch (_that) {
case _StaySegment():
return $default(_that.optionCode,_that.optionName,_that.hourlyRate,_that.startTime,_that.endTime);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String optionCode,  LocalizedText optionName,  double hourlyRate,  DateTime startTime,  DateTime? endTime)?  $default,) {final _that = this;
switch (_that) {
case _StaySegment() when $default != null:
return $default(_that.optionCode,_that.optionName,_that.hourlyRate,_that.startTime,_that.endTime);case _:
  return null;

}
}

}

/// @nodoc


class _StaySegment extends StaySegment {
  const _StaySegment({required this.optionCode, required this.optionName, required this.hourlyRate, required this.startTime, this.endTime}): super._();
  

@override final  String optionCode;
@override final  LocalizedText optionName;
@override final  double hourlyRate;
@override final  DateTime startTime;
@override final  DateTime? endTime;

/// Create a copy of StaySegment
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$StaySegmentCopyWith<_StaySegment> get copyWith => __$StaySegmentCopyWithImpl<_StaySegment>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _StaySegment&&(identical(other.optionCode, optionCode) || other.optionCode == optionCode)&&(identical(other.optionName, optionName) || other.optionName == optionName)&&(identical(other.hourlyRate, hourlyRate) || other.hourlyRate == hourlyRate)&&(identical(other.startTime, startTime) || other.startTime == startTime)&&(identical(other.endTime, endTime) || other.endTime == endTime));
}


@override
int get hashCode => Object.hash(runtimeType,optionCode,optionName,hourlyRate,startTime,endTime);

@override
String toString() {
  return 'StaySegment(optionCode: $optionCode, optionName: $optionName, hourlyRate: $hourlyRate, startTime: $startTime, endTime: $endTime)';
}


}

/// @nodoc
abstract mixin class _$StaySegmentCopyWith<$Res> implements $StaySegmentCopyWith<$Res> {
  factory _$StaySegmentCopyWith(_StaySegment value, $Res Function(_StaySegment) _then) = __$StaySegmentCopyWithImpl;
@override @useResult
$Res call({
 String optionCode, LocalizedText optionName, double hourlyRate, DateTime startTime, DateTime? endTime
});


@override $LocalizedTextCopyWith<$Res> get optionName;

}
/// @nodoc
class __$StaySegmentCopyWithImpl<$Res>
    implements _$StaySegmentCopyWith<$Res> {
  __$StaySegmentCopyWithImpl(this._self, this._then);

  final _StaySegment _self;
  final $Res Function(_StaySegment) _then;

/// Create a copy of StaySegment
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? optionCode = null,Object? optionName = null,Object? hourlyRate = null,Object? startTime = null,Object? endTime = freezed,}) {
  return _then(_StaySegment(
optionCode: null == optionCode ? _self.optionCode : optionCode // ignore: cast_nullable_to_non_nullable
as String,optionName: null == optionName ? _self.optionName : optionName // ignore: cast_nullable_to_non_nullable
as LocalizedText,hourlyRate: null == hourlyRate ? _self.hourlyRate : hourlyRate // ignore: cast_nullable_to_non_nullable
as double,startTime: null == startTime ? _self.startTime : startTime // ignore: cast_nullable_to_non_nullable
as DateTime,endTime: freezed == endTime ? _self.endTime : endTime // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}

/// Create a copy of StaySegment
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get optionName {
  
  return $LocalizedTextCopyWith<$Res>(_self.optionName, (value) {
    return _then(_self.copyWith(optionName: value));
  });
}
}

/// @nodoc
mixin _$StayCost {

 String get optionCode; LocalizedText get optionName; double get hourlyRate; double get hours; double get cost;
/// Create a copy of StayCost
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$StayCostCopyWith<StayCost> get copyWith => _$StayCostCopyWithImpl<StayCost>(this as StayCost, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is StayCost&&(identical(other.optionCode, optionCode) || other.optionCode == optionCode)&&(identical(other.optionName, optionName) || other.optionName == optionName)&&(identical(other.hourlyRate, hourlyRate) || other.hourlyRate == hourlyRate)&&(identical(other.hours, hours) || other.hours == hours)&&(identical(other.cost, cost) || other.cost == cost));
}


@override
int get hashCode => Object.hash(runtimeType,optionCode,optionName,hourlyRate,hours,cost);

@override
String toString() {
  return 'StayCost(optionCode: $optionCode, optionName: $optionName, hourlyRate: $hourlyRate, hours: $hours, cost: $cost)';
}


}

/// @nodoc
abstract mixin class $StayCostCopyWith<$Res>  {
  factory $StayCostCopyWith(StayCost value, $Res Function(StayCost) _then) = _$StayCostCopyWithImpl;
@useResult
$Res call({
 String optionCode, LocalizedText optionName, double hourlyRate, double hours, double cost
});


$LocalizedTextCopyWith<$Res> get optionName;

}
/// @nodoc
class _$StayCostCopyWithImpl<$Res>
    implements $StayCostCopyWith<$Res> {
  _$StayCostCopyWithImpl(this._self, this._then);

  final StayCost _self;
  final $Res Function(StayCost) _then;

/// Create a copy of StayCost
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? optionCode = null,Object? optionName = null,Object? hourlyRate = null,Object? hours = null,Object? cost = null,}) {
  return _then(_self.copyWith(
optionCode: null == optionCode ? _self.optionCode : optionCode // ignore: cast_nullable_to_non_nullable
as String,optionName: null == optionName ? _self.optionName : optionName // ignore: cast_nullable_to_non_nullable
as LocalizedText,hourlyRate: null == hourlyRate ? _self.hourlyRate : hourlyRate // ignore: cast_nullable_to_non_nullable
as double,hours: null == hours ? _self.hours : hours // ignore: cast_nullable_to_non_nullable
as double,cost: null == cost ? _self.cost : cost // ignore: cast_nullable_to_non_nullable
as double,
  ));
}
/// Create a copy of StayCost
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get optionName {
  
  return $LocalizedTextCopyWith<$Res>(_self.optionName, (value) {
    return _then(_self.copyWith(optionName: value));
  });
}
}


/// Adds pattern-matching-related methods to [StayCost].
extension StayCostPatterns on StayCost {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _StayCost value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _StayCost() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _StayCost value)  $default,){
final _that = this;
switch (_that) {
case _StayCost():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _StayCost value)?  $default,){
final _that = this;
switch (_that) {
case _StayCost() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String optionCode,  LocalizedText optionName,  double hourlyRate,  double hours,  double cost)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _StayCost() when $default != null:
return $default(_that.optionCode,_that.optionName,_that.hourlyRate,_that.hours,_that.cost);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String optionCode,  LocalizedText optionName,  double hourlyRate,  double hours,  double cost)  $default,) {final _that = this;
switch (_that) {
case _StayCost():
return $default(_that.optionCode,_that.optionName,_that.hourlyRate,_that.hours,_that.cost);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String optionCode,  LocalizedText optionName,  double hourlyRate,  double hours,  double cost)?  $default,) {final _that = this;
switch (_that) {
case _StayCost() when $default != null:
return $default(_that.optionCode,_that.optionName,_that.hourlyRate,_that.hours,_that.cost);case _:
  return null;

}
}

}

/// @nodoc


class _StayCost extends StayCost {
  const _StayCost({required this.optionCode, required this.optionName, required this.hourlyRate, required this.hours, required this.cost}): super._();
  

@override final  String optionCode;
@override final  LocalizedText optionName;
@override final  double hourlyRate;
@override final  double hours;
@override final  double cost;

/// Create a copy of StayCost
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$StayCostCopyWith<_StayCost> get copyWith => __$StayCostCopyWithImpl<_StayCost>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _StayCost&&(identical(other.optionCode, optionCode) || other.optionCode == optionCode)&&(identical(other.optionName, optionName) || other.optionName == optionName)&&(identical(other.hourlyRate, hourlyRate) || other.hourlyRate == hourlyRate)&&(identical(other.hours, hours) || other.hours == hours)&&(identical(other.cost, cost) || other.cost == cost));
}


@override
int get hashCode => Object.hash(runtimeType,optionCode,optionName,hourlyRate,hours,cost);

@override
String toString() {
  return 'StayCost(optionCode: $optionCode, optionName: $optionName, hourlyRate: $hourlyRate, hours: $hours, cost: $cost)';
}


}

/// @nodoc
abstract mixin class _$StayCostCopyWith<$Res> implements $StayCostCopyWith<$Res> {
  factory _$StayCostCopyWith(_StayCost value, $Res Function(_StayCost) _then) = __$StayCostCopyWithImpl;
@override @useResult
$Res call({
 String optionCode, LocalizedText optionName, double hourlyRate, double hours, double cost
});


@override $LocalizedTextCopyWith<$Res> get optionName;

}
/// @nodoc
class __$StayCostCopyWithImpl<$Res>
    implements _$StayCostCopyWith<$Res> {
  __$StayCostCopyWithImpl(this._self, this._then);

  final _StayCost _self;
  final $Res Function(_StayCost) _then;

/// Create a copy of StayCost
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? optionCode = null,Object? optionName = null,Object? hourlyRate = null,Object? hours = null,Object? cost = null,}) {
  return _then(_StayCost(
optionCode: null == optionCode ? _self.optionCode : optionCode // ignore: cast_nullable_to_non_nullable
as String,optionName: null == optionName ? _self.optionName : optionName // ignore: cast_nullable_to_non_nullable
as LocalizedText,hourlyRate: null == hourlyRate ? _self.hourlyRate : hourlyRate // ignore: cast_nullable_to_non_nullable
as double,hours: null == hours ? _self.hours : hours // ignore: cast_nullable_to_non_nullable
as double,cost: null == cost ? _self.cost : cost // ignore: cast_nullable_to_non_nullable
as double,
  ));
}

/// Create a copy of StayCost
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get optionName {
  
  return $LocalizedTextCopyWith<$Res>(_self.optionName, (value) {
    return _then(_self.copyWith(optionName: value));
  });
}
}

/// @nodoc
mixin _$Stay {

 int get id; int get placeId; PlaceKind get placeKind; LocalizedText get placeName; String? get customerId; String? get customerName; DateTime get createdAt; DateTime? get startedAt; DateTime? get endedAt; double? get totalCost; StayStatus get status; String? get notes; List<RateOption> get options;/// The tariff's step: the clock is billed in these minutes (15 = quarter hours)
 int get roundingMinutes; String? get currentOptionCode; LocalizedText? get currentOptionName; List<StayCost> get costs; List<StayMember> get members; List<StaySegment> get segments;/// The till's receipt, projected by Spaces: null while the bill is open
 int? get receiptNumber; DateTime? get paidAt;/// "Cash", "Card", "InstaPay", "Account" (the customer's tab) or "Mixed"
 String? get paidWith;/// The Sales ticket the time was billed on: what the receipt opens
 int? get ticketId;
/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$StayCopyWith<Stay> get copyWith => _$StayCopyWithImpl<Stay>(this as Stay, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Stay&&(identical(other.id, id) || other.id == id)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.startedAt, startedAt) || other.startedAt == startedAt)&&(identical(other.endedAt, endedAt) || other.endedAt == endedAt)&&(identical(other.totalCost, totalCost) || other.totalCost == totalCost)&&(identical(other.status, status) || other.status == status)&&(identical(other.notes, notes) || other.notes == notes)&&const DeepCollectionEquality().equals(other.options, options)&&(identical(other.roundingMinutes, roundingMinutes) || other.roundingMinutes == roundingMinutes)&&(identical(other.currentOptionCode, currentOptionCode) || other.currentOptionCode == currentOptionCode)&&(identical(other.currentOptionName, currentOptionName) || other.currentOptionName == currentOptionName)&&const DeepCollectionEquality().equals(other.costs, costs)&&const DeepCollectionEquality().equals(other.members, members)&&const DeepCollectionEquality().equals(other.segments, segments)&&(identical(other.receiptNumber, receiptNumber) || other.receiptNumber == receiptNumber)&&(identical(other.paidAt, paidAt) || other.paidAt == paidAt)&&(identical(other.paidWith, paidWith) || other.paidWith == paidWith)&&(identical(other.ticketId, ticketId) || other.ticketId == ticketId));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,placeId,placeKind,placeName,customerId,customerName,createdAt,startedAt,endedAt,totalCost,status,notes,const DeepCollectionEquality().hash(options),roundingMinutes,currentOptionCode,currentOptionName,const DeepCollectionEquality().hash(costs),const DeepCollectionEquality().hash(members),const DeepCollectionEquality().hash(segments),receiptNumber,paidAt,paidWith,ticketId]);

@override
String toString() {
  return 'Stay(id: $id, placeId: $placeId, placeKind: $placeKind, placeName: $placeName, customerId: $customerId, customerName: $customerName, createdAt: $createdAt, startedAt: $startedAt, endedAt: $endedAt, totalCost: $totalCost, status: $status, notes: $notes, options: $options, roundingMinutes: $roundingMinutes, currentOptionCode: $currentOptionCode, currentOptionName: $currentOptionName, costs: $costs, members: $members, segments: $segments, receiptNumber: $receiptNumber, paidAt: $paidAt, paidWith: $paidWith, ticketId: $ticketId)';
}


}

/// @nodoc
abstract mixin class $StayCopyWith<$Res>  {
  factory $StayCopyWith(Stay value, $Res Function(Stay) _then) = _$StayCopyWithImpl;
@useResult
$Res call({
 int id, int placeId, PlaceKind placeKind, LocalizedText placeName, String? customerId, String? customerName, DateTime createdAt, DateTime? startedAt, DateTime? endedAt, double? totalCost, StayStatus status, String? notes, List<RateOption> options, int roundingMinutes, String? currentOptionCode, LocalizedText? currentOptionName, List<StayCost> costs, List<StayMember> members, List<StaySegment> segments, int? receiptNumber, DateTime? paidAt, String? paidWith, int? ticketId
});


$LocalizedTextCopyWith<$Res> get placeName;$LocalizedTextCopyWith<$Res>? get currentOptionName;

}
/// @nodoc
class _$StayCopyWithImpl<$Res>
    implements $StayCopyWith<$Res> {
  _$StayCopyWithImpl(this._self, this._then);

  final Stay _self;
  final $Res Function(Stay) _then;

/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? placeId = null,Object? placeKind = null,Object? placeName = null,Object? customerId = freezed,Object? customerName = freezed,Object? createdAt = null,Object? startedAt = freezed,Object? endedAt = freezed,Object? totalCost = freezed,Object? status = null,Object? notes = freezed,Object? options = null,Object? roundingMinutes = null,Object? currentOptionCode = freezed,Object? currentOptionName = freezed,Object? costs = null,Object? members = null,Object? segments = null,Object? receiptNumber = freezed,Object? paidAt = freezed,Object? paidWith = freezed,Object? ticketId = freezed,}) {
  return _then(_self.copyWith(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,placeId: null == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int,placeKind: null == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind,placeName: null == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,startedAt: freezed == startedAt ? _self.startedAt : startedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,endedAt: freezed == endedAt ? _self.endedAt : endedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,totalCost: freezed == totalCost ? _self.totalCost : totalCost // ignore: cast_nullable_to_non_nullable
as double?,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as StayStatus,notes: freezed == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String?,options: null == options ? _self.options : options // ignore: cast_nullable_to_non_nullable
as List<RateOption>,roundingMinutes: null == roundingMinutes ? _self.roundingMinutes : roundingMinutes // ignore: cast_nullable_to_non_nullable
as int,currentOptionCode: freezed == currentOptionCode ? _self.currentOptionCode : currentOptionCode // ignore: cast_nullable_to_non_nullable
as String?,currentOptionName: freezed == currentOptionName ? _self.currentOptionName : currentOptionName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,costs: null == costs ? _self.costs : costs // ignore: cast_nullable_to_non_nullable
as List<StayCost>,members: null == members ? _self.members : members // ignore: cast_nullable_to_non_nullable
as List<StayMember>,segments: null == segments ? _self.segments : segments // ignore: cast_nullable_to_non_nullable
as List<StaySegment>,receiptNumber: freezed == receiptNumber ? _self.receiptNumber : receiptNumber // ignore: cast_nullable_to_non_nullable
as int?,paidAt: freezed == paidAt ? _self.paidAt : paidAt // ignore: cast_nullable_to_non_nullable
as DateTime?,paidWith: freezed == paidWith ? _self.paidWith : paidWith // ignore: cast_nullable_to_non_nullable
as String?,ticketId: freezed == ticketId ? _self.ticketId : ticketId // ignore: cast_nullable_to_non_nullable
as int?,
  ));
}
/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get placeName {
  
  return $LocalizedTextCopyWith<$Res>(_self.placeName, (value) {
    return _then(_self.copyWith(placeName: value));
  });
}/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get currentOptionName {
    if (_self.currentOptionName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.currentOptionName!, (value) {
    return _then(_self.copyWith(currentOptionName: value));
  });
}
}


/// Adds pattern-matching-related methods to [Stay].
extension StayPatterns on Stay {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Stay value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Stay() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Stay value)  $default,){
final _that = this;
switch (_that) {
case _Stay():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Stay value)?  $default,){
final _that = this;
switch (_that) {
case _Stay() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int id,  int placeId,  PlaceKind placeKind,  LocalizedText placeName,  String? customerId,  String? customerName,  DateTime createdAt,  DateTime? startedAt,  DateTime? endedAt,  double? totalCost,  StayStatus status,  String? notes,  List<RateOption> options,  int roundingMinutes,  String? currentOptionCode,  LocalizedText? currentOptionName,  List<StayCost> costs,  List<StayMember> members,  List<StaySegment> segments,  int? receiptNumber,  DateTime? paidAt,  String? paidWith,  int? ticketId)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Stay() when $default != null:
return $default(_that.id,_that.placeId,_that.placeKind,_that.placeName,_that.customerId,_that.customerName,_that.createdAt,_that.startedAt,_that.endedAt,_that.totalCost,_that.status,_that.notes,_that.options,_that.roundingMinutes,_that.currentOptionCode,_that.currentOptionName,_that.costs,_that.members,_that.segments,_that.receiptNumber,_that.paidAt,_that.paidWith,_that.ticketId);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int id,  int placeId,  PlaceKind placeKind,  LocalizedText placeName,  String? customerId,  String? customerName,  DateTime createdAt,  DateTime? startedAt,  DateTime? endedAt,  double? totalCost,  StayStatus status,  String? notes,  List<RateOption> options,  int roundingMinutes,  String? currentOptionCode,  LocalizedText? currentOptionName,  List<StayCost> costs,  List<StayMember> members,  List<StaySegment> segments,  int? receiptNumber,  DateTime? paidAt,  String? paidWith,  int? ticketId)  $default,) {final _that = this;
switch (_that) {
case _Stay():
return $default(_that.id,_that.placeId,_that.placeKind,_that.placeName,_that.customerId,_that.customerName,_that.createdAt,_that.startedAt,_that.endedAt,_that.totalCost,_that.status,_that.notes,_that.options,_that.roundingMinutes,_that.currentOptionCode,_that.currentOptionName,_that.costs,_that.members,_that.segments,_that.receiptNumber,_that.paidAt,_that.paidWith,_that.ticketId);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int id,  int placeId,  PlaceKind placeKind,  LocalizedText placeName,  String? customerId,  String? customerName,  DateTime createdAt,  DateTime? startedAt,  DateTime? endedAt,  double? totalCost,  StayStatus status,  String? notes,  List<RateOption> options,  int roundingMinutes,  String? currentOptionCode,  LocalizedText? currentOptionName,  List<StayCost> costs,  List<StayMember> members,  List<StaySegment> segments,  int? receiptNumber,  DateTime? paidAt,  String? paidWith,  int? ticketId)?  $default,) {final _that = this;
switch (_that) {
case _Stay() when $default != null:
return $default(_that.id,_that.placeId,_that.placeKind,_that.placeName,_that.customerId,_that.customerName,_that.createdAt,_that.startedAt,_that.endedAt,_that.totalCost,_that.status,_that.notes,_that.options,_that.roundingMinutes,_that.currentOptionCode,_that.currentOptionName,_that.costs,_that.members,_that.segments,_that.receiptNumber,_that.paidAt,_that.paidWith,_that.ticketId);case _:
  return null;

}
}

}

/// @nodoc


class _Stay extends Stay {
  const _Stay({required this.id, required this.placeId, this.placeKind = PlaceKind.room, required this.placeName, this.customerId, this.customerName, required this.createdAt, this.startedAt, this.endedAt, this.totalCost, required this.status, this.notes, final  List<RateOption> options = const [], this.roundingMinutes = 15, this.currentOptionCode, this.currentOptionName, final  List<StayCost> costs = const [], final  List<StayMember> members = const [], final  List<StaySegment> segments = const [], this.receiptNumber, this.paidAt, this.paidWith, this.ticketId}): _options = options,_costs = costs,_members = members,_segments = segments,super._();
  

@override final  int id;
@override final  int placeId;
@override@JsonKey() final  PlaceKind placeKind;
@override final  LocalizedText placeName;
@override final  String? customerId;
@override final  String? customerName;
@override final  DateTime createdAt;
@override final  DateTime? startedAt;
@override final  DateTime? endedAt;
@override final  double? totalCost;
@override final  StayStatus status;
@override final  String? notes;
 final  List<RateOption> _options;
@override@JsonKey() List<RateOption> get options {
  if (_options is EqualUnmodifiableListView) return _options;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_options);
}

/// The tariff's step: the clock is billed in these minutes (15 = quarter hours)
@override@JsonKey() final  int roundingMinutes;
@override final  String? currentOptionCode;
@override final  LocalizedText? currentOptionName;
 final  List<StayCost> _costs;
@override@JsonKey() List<StayCost> get costs {
  if (_costs is EqualUnmodifiableListView) return _costs;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_costs);
}

 final  List<StayMember> _members;
@override@JsonKey() List<StayMember> get members {
  if (_members is EqualUnmodifiableListView) return _members;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_members);
}

 final  List<StaySegment> _segments;
@override@JsonKey() List<StaySegment> get segments {
  if (_segments is EqualUnmodifiableListView) return _segments;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_segments);
}

/// The till's receipt, projected by Spaces: null while the bill is open
@override final  int? receiptNumber;
@override final  DateTime? paidAt;
/// "Cash", "Card", "InstaPay", "Account" (the customer's tab) or "Mixed"
@override final  String? paidWith;
/// The Sales ticket the time was billed on: what the receipt opens
@override final  int? ticketId;

/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$StayCopyWith<_Stay> get copyWith => __$StayCopyWithImpl<_Stay>(this, _$identity);



@override
bool operator ==(Object other) {
  return identical(this, other) || (other.runtimeType == runtimeType&&other is _Stay&&(identical(other.id, id) || other.id == id)&&(identical(other.placeId, placeId) || other.placeId == placeId)&&(identical(other.placeKind, placeKind) || other.placeKind == placeKind)&&(identical(other.placeName, placeName) || other.placeName == placeName)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.customerName, customerName) || other.customerName == customerName)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.startedAt, startedAt) || other.startedAt == startedAt)&&(identical(other.endedAt, endedAt) || other.endedAt == endedAt)&&(identical(other.totalCost, totalCost) || other.totalCost == totalCost)&&(identical(other.status, status) || other.status == status)&&(identical(other.notes, notes) || other.notes == notes)&&const DeepCollectionEquality().equals(other._options, _options)&&(identical(other.roundingMinutes, roundingMinutes) || other.roundingMinutes == roundingMinutes)&&(identical(other.currentOptionCode, currentOptionCode) || other.currentOptionCode == currentOptionCode)&&(identical(other.currentOptionName, currentOptionName) || other.currentOptionName == currentOptionName)&&const DeepCollectionEquality().equals(other._costs, _costs)&&const DeepCollectionEquality().equals(other._members, _members)&&const DeepCollectionEquality().equals(other._segments, _segments)&&(identical(other.receiptNumber, receiptNumber) || other.receiptNumber == receiptNumber)&&(identical(other.paidAt, paidAt) || other.paidAt == paidAt)&&(identical(other.paidWith, paidWith) || other.paidWith == paidWith)&&(identical(other.ticketId, ticketId) || other.ticketId == ticketId));
}


@override
int get hashCode => Object.hashAll([runtimeType,id,placeId,placeKind,placeName,customerId,customerName,createdAt,startedAt,endedAt,totalCost,status,notes,const DeepCollectionEquality().hash(_options),roundingMinutes,currentOptionCode,currentOptionName,const DeepCollectionEquality().hash(_costs),const DeepCollectionEquality().hash(_members),const DeepCollectionEquality().hash(_segments),receiptNumber,paidAt,paidWith,ticketId]);

@override
String toString() {
  return 'Stay(id: $id, placeId: $placeId, placeKind: $placeKind, placeName: $placeName, customerId: $customerId, customerName: $customerName, createdAt: $createdAt, startedAt: $startedAt, endedAt: $endedAt, totalCost: $totalCost, status: $status, notes: $notes, options: $options, roundingMinutes: $roundingMinutes, currentOptionCode: $currentOptionCode, currentOptionName: $currentOptionName, costs: $costs, members: $members, segments: $segments, receiptNumber: $receiptNumber, paidAt: $paidAt, paidWith: $paidWith, ticketId: $ticketId)';
}


}

/// @nodoc
abstract mixin class _$StayCopyWith<$Res> implements $StayCopyWith<$Res> {
  factory _$StayCopyWith(_Stay value, $Res Function(_Stay) _then) = __$StayCopyWithImpl;
@override @useResult
$Res call({
 int id, int placeId, PlaceKind placeKind, LocalizedText placeName, String? customerId, String? customerName, DateTime createdAt, DateTime? startedAt, DateTime? endedAt, double? totalCost, StayStatus status, String? notes, List<RateOption> options, int roundingMinutes, String? currentOptionCode, LocalizedText? currentOptionName, List<StayCost> costs, List<StayMember> members, List<StaySegment> segments, int? receiptNumber, DateTime? paidAt, String? paidWith, int? ticketId
});


@override $LocalizedTextCopyWith<$Res> get placeName;@override $LocalizedTextCopyWith<$Res>? get currentOptionName;

}
/// @nodoc
class __$StayCopyWithImpl<$Res>
    implements _$StayCopyWith<$Res> {
  __$StayCopyWithImpl(this._self, this._then);

  final _Stay _self;
  final $Res Function(_Stay) _then;

/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? placeId = null,Object? placeKind = null,Object? placeName = null,Object? customerId = freezed,Object? customerName = freezed,Object? createdAt = null,Object? startedAt = freezed,Object? endedAt = freezed,Object? totalCost = freezed,Object? status = null,Object? notes = freezed,Object? options = null,Object? roundingMinutes = null,Object? currentOptionCode = freezed,Object? currentOptionName = freezed,Object? costs = null,Object? members = null,Object? segments = null,Object? receiptNumber = freezed,Object? paidAt = freezed,Object? paidWith = freezed,Object? ticketId = freezed,}) {
  return _then(_Stay(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,placeId: null == placeId ? _self.placeId : placeId // ignore: cast_nullable_to_non_nullable
as int,placeKind: null == placeKind ? _self.placeKind : placeKind // ignore: cast_nullable_to_non_nullable
as PlaceKind,placeName: null == placeName ? _self.placeName : placeName // ignore: cast_nullable_to_non_nullable
as LocalizedText,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,customerName: freezed == customerName ? _self.customerName : customerName // ignore: cast_nullable_to_non_nullable
as String?,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,startedAt: freezed == startedAt ? _self.startedAt : startedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,endedAt: freezed == endedAt ? _self.endedAt : endedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,totalCost: freezed == totalCost ? _self.totalCost : totalCost // ignore: cast_nullable_to_non_nullable
as double?,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as StayStatus,notes: freezed == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String?,options: null == options ? _self._options : options // ignore: cast_nullable_to_non_nullable
as List<RateOption>,roundingMinutes: null == roundingMinutes ? _self.roundingMinutes : roundingMinutes // ignore: cast_nullable_to_non_nullable
as int,currentOptionCode: freezed == currentOptionCode ? _self.currentOptionCode : currentOptionCode // ignore: cast_nullable_to_non_nullable
as String?,currentOptionName: freezed == currentOptionName ? _self.currentOptionName : currentOptionName // ignore: cast_nullable_to_non_nullable
as LocalizedText?,costs: null == costs ? _self._costs : costs // ignore: cast_nullable_to_non_nullable
as List<StayCost>,members: null == members ? _self._members : members // ignore: cast_nullable_to_non_nullable
as List<StayMember>,segments: null == segments ? _self._segments : segments // ignore: cast_nullable_to_non_nullable
as List<StaySegment>,receiptNumber: freezed == receiptNumber ? _self.receiptNumber : receiptNumber // ignore: cast_nullable_to_non_nullable
as int?,paidAt: freezed == paidAt ? _self.paidAt : paidAt // ignore: cast_nullable_to_non_nullable
as DateTime?,paidWith: freezed == paidWith ? _self.paidWith : paidWith // ignore: cast_nullable_to_non_nullable
as String?,ticketId: freezed == ticketId ? _self.ticketId : ticketId // ignore: cast_nullable_to_non_nullable
as int?,
  ));
}

/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res> get placeName {
  
  return $LocalizedTextCopyWith<$Res>(_self.placeName, (value) {
    return _then(_self.copyWith(placeName: value));
  });
}/// Create a copy of Stay
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LocalizedTextCopyWith<$Res>? get currentOptionName {
    if (_self.currentOptionName == null) {
    return null;
  }

  return $LocalizedTextCopyWith<$Res>(_self.currentOptionName!, (value) {
    return _then(_self.copyWith(currentOptionName: value));
  });
}
}

// dart format on
