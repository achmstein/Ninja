
/// How far back the bills reach. One read, no paging: a regular's three
/// months of bills is a short list.
const historyDays = 90;

/// An open bill is re-read now and then: a friend's round landing on the
/// same bill sends this phone no event.
const openBillRefresh = Duration(seconds: 30);
