package net.ninjapp.keycloak.phone;

import java.util.List;
import java.util.Map;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.FormParam;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.OPTIONS;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.jboss.logging.Logger;
import org.keycloak.Config;
import org.keycloak.models.ClientModel;
import org.keycloak.models.Constants;
import org.keycloak.models.FederatedIdentityModel;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.models.RealmModel;
import org.keycloak.models.RoleModel;
import org.keycloak.models.UserManager;
import org.keycloak.models.UserModel;
import org.keycloak.models.AdminRoles;
import org.keycloak.services.managers.AppAuthManager;
import org.keycloak.services.managers.AuthenticationManager;
import org.keycloak.services.resource.RealmResourceProvider;
import org.keycloak.services.resource.RealmResourceProviderFactory;

/**
 * Whether the phone is offered to customers right now (a code can reach any number, not only test ones):
 * GET /realms/{business}/phone-sign-in/status answers {"available":true|false}
 * (Keycloak's web layer answers a realm extension only below its own path).
 * The web and the phone app ask it before offering the phone, so switching
 * WhatsApp on or off on the control panel shows or hides the phone sign-in
 * with no new build. It says nothing about anyone, so any page may ask it.
 */
public class PhoneStatusResource implements RealmResourceProvider {

    private static final Logger LOG = Logger.getLogger(PhoneStatusResource.class);

    private final KeycloakSession session;

    PhoneStatusResource(KeycloakSession session) {
        this.session = session;
    }

    @Override
    public Object getResource() {
        return this;
    }

    @GET
    @Path("status")
    @Produces(MediaType.APPLICATION_JSON)
    public Response status() {
        boolean available = PhoneFormAuthenticatorFactory.sender().offered();
        return open(Response.ok("{\"available\":" + available + "}"))
                .header("Cache-Control", "public, max-age=30")
                .build();
    }

    @OPTIONS
    @Path("status")
    public Response preflight() {
        return open(Response.noContent())
                .header("Access-Control-Allow-Methods", "GET, OPTIONS")
                .header("Access-Control-Max-Age", "86400")
                .build();
    }

    /** How long ago an account may have been made and still be the empty one a sign-in just made, ms. */
    private static final long JUST_MADE = 30 * 60 * 1000L;

    /**
     * A signed-in customer proving the number is theirs (one who came in by
     * Google or Apple, whose number no code has shown yet): POST
     * /realms/{business}/phone-sign-in/prove with their access token and
     * {@code phone}, which has a code sent to it; then with {@code phone} and
     * {@code code}. The answer is {"result": ...}:
     *
     * <ul>
     * <li>{@code sent}, {@code too_soon}, {@code too_many}, {@code unavailable},
     *     {@code invalid}: the sending, as the sign-in by phone says them;</li>
     * <li>{@code wrong}, {@code gone}: the code;</li>
     * <li>{@code proved}: the number is on their account, proved;</li>
     * <li>{@code joined}: the number already had an account, and theirs was
     *     the empty one this sign-in just made, so their Google or Apple now
     *     opens the number's account and the empty one is gone. Their tokens
     *     are the gone account's: the app signs the number in with the same
     *     code, left good for it;</li>
     * <li>{@code merge}: the number has an account and theirs is not a new
     *     empty one: two used accounts, one person. Nothing is changed here;
     *     the code is left good and a proof is kept for {@link #MERGE_LIFE}
     *     seconds, which Identity reads ({@code merge-proof}) to fold their
     *     account, with its orders and points, into the number's, and the app
     *     then signs the number in with the same code.</li>
     * </ul>
     */
    @POST
    @Path("prove")
    @Consumes(MediaType.APPLICATION_FORM_URLENCODED)
    @Produces(MediaType.APPLICATION_JSON)
    public Response prove(@FormParam("phone") String phone, @FormParam("code") String code) {
        AuthenticationManager.AuthResult auth = new AppAuthManager.BearerTokenAuthenticator(session).authenticate();
        if (auth == null || auth.getUser() == null || auth.getToken() == null) {
            return open(Response.status(Response.Status.UNAUTHORIZED)).build();
        }
        // The customers' own apps only: no other client's token proves a number
        String client = auth.getToken().getIssuedFor();
        if (!Phone.BROWSER_CLIENTS.contains(client) && !Phone.DIRECT_GRANT_CLIENTS.contains(client)) {
            return open(Response.status(Response.Status.FORBIDDEN)).build();
        }
        CodeSender sender = PhoneFormAuthenticatorFactory.sender();
        if (!sender.available()) {
            return result("unavailable");
        }
        String number = Phone.international(phone);
        if (number == null) {
            return result("invalid");
        }
        RealmModel realm = session.getContext().getRealm();
        UserModel user = auth.getUser();
        PhoneCodes codes = new PhoneCodes(session, realm, sender);

        if (code == null || code.isBlank()) {
            if (number.equals(user.getFirstAttribute(Phone.ATTRIBUTE)) && proved(user)) {
                return result("proved");
            }
            String locale = session.getContext().resolveLocale(user).getLanguage();
            return result(switch (codes.send(number, locale)) {
                case OK -> "sent";
                case TOO_SOON -> "too_soon";
                case TOO_MANY -> "too_many";
                case UNREACHABLE -> "unavailable";
            });
        }

        // Looked at and left: whose number it is decides whether it is spent here or by the sign-in after
        switch (codes.check(number, code, false)) {
            case WRONG:
                return result("wrong");
            case GONE:
                return result("gone");
            default:
                break;
        }
        UserModel owner = PhoneAccounts.find(session, realm, number);
        if (owner == null || owner.getId().equals(user.getId())) {
            if (codes.check(number, code, true) != PhoneCodes.Checked.RIGHT) {
                return result("gone");
            }
            user.setSingleAttribute(Phone.ATTRIBUTE, number);
            user.setSingleAttribute(Phone.VERIFIED_ATTRIBUTE, "true");
            return result("proved");
        }

        List<FederatedIdentityModel> ways = session.users().getFederatedIdentitiesStream(realm, user).toList();
        Long made = user.getCreatedTimestamp();
        boolean emptyNewAccount = !ways.isEmpty() && !proved(user)
                && made != null && System.currentTimeMillis() - made < JUST_MADE;
        if (!emptyNewAccount) {
            // Kept where only this realm's user managers can read it (not on the account, whose attributes the
            // customer may write): the right code just now, for this account, to that number's account
            session.singleUseObjects().remove(mergeKey(realm, user.getId()));
            session.singleUseObjects().put(mergeKey(realm, user.getId()), MERGE_LIFE, Map.of(MERGE_OWNER, owner.getId()));
            LOG.infof("A used account proved a number that has another account in realm %s: kept for the fold", realm.getName());
            return result("merge");
        }
        // Their Google or Apple goes over to the number's account, and the empty account this sign-in made goes
        String email = user.getEmail();
        boolean emailVerified = user.isEmailVerified();
        for (FederatedIdentityModel way : ways) {
            session.users().removeFederatedIdentity(realm, user, way.getIdentityProvider());
        }
        new UserManager(session).removeUser(realm, user);
        for (FederatedIdentityModel way : ways) {
            if (session.users().getFederatedIdentity(realm, owner, way.getIdentityProvider()) == null) {
                session.users().addFederatedIdentity(realm, owner, way);
            }
        }
        if (email != null && owner.getEmail() == null && session.users().getUserByEmail(realm, email) == null) {
            owner.setEmail(email);
            owner.setEmailVerified(emailVerified);
        }
        LOG.infof("A new %s sign-in joined the account of its proved number in realm %s", ways.get(0).getIdentityProvider(), realm.getName());
        return result("joined");
    }

    /** How long a proved number's fold waits for Identity, seconds: as long as the code it was proved by. */
    static final int MERGE_LIFE = Phone.CODE_LIFE;

    private static final String MERGE_OWNER = "owner";

    private static String mergeKey(RealmModel realm, String userId) {
        return "ninja-phone:merge:" + realm.getId() + ":" + userId;
    }

    /**
     * Identity, folding a customer's account into their proved number's:
     * POST /realms/{business}/phone-sign-in/merge-proof with {@code user},
     * by a token that may manage the realm's users, answers {"owner": id}
     * once and forgets it; 404 when there is none (never proved, or too long
     * ago). Only Identity's service account holds that role.
     */
    @POST
    @Path("merge-proof")
    @Consumes(MediaType.APPLICATION_FORM_URLENCODED)
    @Produces(MediaType.APPLICATION_JSON)
    public Response mergeProof(@FormParam("user") String userId) {
        AuthenticationManager.AuthResult auth = new AppAuthManager.BearerTokenAuthenticator(session).authenticate();
        if (auth == null || auth.getUser() == null) {
            return Response.status(Response.Status.UNAUTHORIZED).build();
        }
        RealmModel realm = session.getContext().getRealm();
        ClientModel management = realm.getClientByClientId(Constants.REALM_MANAGEMENT_CLIENT_ID);
        RoleModel manageUsers = management == null ? null : management.getRole(AdminRoles.MANAGE_USERS);
        if (manageUsers == null || !auth.getUser().hasRole(manageUsers)) {
            return Response.status(Response.Status.FORBIDDEN).build();
        }
        if (userId == null || userId.isBlank()) {
            return Response.status(Response.Status.BAD_REQUEST).build();
        }
        Map<String, String> proof = session.singleUseObjects().remove(mergeKey(realm, userId));
        if (proof == null || proof.get(MERGE_OWNER) == null) {
            return Response.status(Response.Status.NOT_FOUND).header("Cache-Control", "no-store").build();
        }
        return Response.ok("{\"owner\":\"" + proof.get(MERGE_OWNER) + "\"}")
                .header("Cache-Control", "no-store")
                .build();
    }

    @OPTIONS
    @Path("prove")
    public Response provePreflight() {
        return open(Response.noContent())
                .header("Access-Control-Allow-Methods", "POST, OPTIONS")
                .header("Access-Control-Allow-Headers", "Authorization, Content-Type")
                .header("Access-Control-Max-Age", "86400")
                .build();
    }

    private static boolean proved(UserModel user) {
        return "true".equals(user.getFirstAttribute(Phone.VERIFIED_ATTRIBUTE));
    }

    private static Response result(String result) {
        return open(Response.ok("{\"result\":\"" + result + "\"}"))
                .header("Cache-Control", "no-store")
                .build();
    }

    private static Response.ResponseBuilder open(Response.ResponseBuilder response) {
        return response.header("Access-Control-Allow-Origin", "*");
    }

    @Override
    public void close() {
    }

    public static class Factory implements RealmResourceProviderFactory {
        @Override
        public String getId() {
            return "phone-sign-in";
        }

        @Override
        public RealmResourceProvider create(KeycloakSession session) {
            return new PhoneStatusResource(session);
        }

        @Override
        public void init(Config.Scope config) {
        }

        @Override
        public void postInit(KeycloakSessionFactory factory) {
        }

        @Override
        public void close() {
        }
    }
}
