package net.ninjapp.keycloak.phone;

import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.UserModel;

/**
 * Whose account a proved number is, and making one for a number that has
 * none.
 *
 * An account belongs to a number only when the number was proved for it:
 * the accounts made here (their username is the number), and any other
 * whose number was marked verified. An account that merely has the number
 * typed into its profile is not it: anyone can type any number there, and
 * signing the number's real owner in to that account would hand them, and
 * what they order, to whoever made it.
 */
final class PhoneAccounts {
    private PhoneAccounts() {
    }

    /** The enabled account this proved number signs in to, or null when it has none yet. */
    static UserModel find(KeycloakSession session, RealmModel realm, String number) {
        UserModel own = session.users().getUserByUsername(realm, number);
        if (own != null) {
            return own;
        }
        UserModel proved = session.users().searchForUserByUserAttributeStream(realm, Phone.ATTRIBUTE, number)
                .filter(user -> "true".equals(user.getFirstAttribute(Phone.VERIFIED_ATTRIBUTE)))
                .findFirst()
                .orElse(null);
        if (proved != null) {
            return proved;
        }
        // The account the till made for this number, still no one's: proving
        // the number is what it waited for, so it is the owner's now, with what gathered on it
        UserModel waiting = session.users().searchForUserByUserAttributeStream(realm, Phone.ATTRIBUTE, number)
                .filter(PhoneAccounts::unclaimed)
                .findFirst()
                .orElse(null);
        if (waiting != null) {
            waiting.setSingleAttribute(Phone.VERIFIED_ATTRIBUTE, "true");
            waiting.setSingleAttribute(CLAIMED_AT, java.time.Instant.now().toString());
        }
        return waiting;
    }

    /** Identity.API's CounterCustomer: added at the counter, on its stand-in address. */
    private static final String ORIGIN = "origin";
    private static final String CLAIMED_AT = "claimedAt";
    private static final String STAND_IN_DOMAIN = "@counter.invalid";

    private static boolean unclaimed(UserModel user) {
        String email = user.getEmail();
        return user.isEnabled()
                && "counter".equals(user.getFirstAttribute(ORIGIN))
                && email != null && email.toLowerCase(java.util.Locale.ROOT).endsWith(STAND_IN_DOMAIN)
                && !"true".equals(user.getFirstAttribute(Phone.VERIFIED_ATTRIBUTE));
    }

    /** A new account for a number just proved, with the name its owner gave. */
    static UserModel create(KeycloakSession session, RealmModel realm, String number, String firstName, String lastName) {
        UserModel user = session.users().addUser(realm, number);
        user.setEnabled(true);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setSingleAttribute(Phone.ATTRIBUTE, number);
        user.setSingleAttribute(Phone.VERIFIED_ATTRIBUTE, "true");
        return user;
    }

    /** A name's part as it is kept: trimmed, and null when nothing was given or it is too long to be one. */
    static String namePart(String text) {
        if (text == null) {
            return null;
        }
        String part = text.trim();
        return part.isEmpty() || part.length() > 100 ? null : part;
    }
}
