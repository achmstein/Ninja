
/// While a guest is at the provider's checkout the list is re-read this
/// often, so "Paying…" turns to paid (and the bill may settle itself) soon
const onlinePendingPoll = Duration(seconds: 5);
