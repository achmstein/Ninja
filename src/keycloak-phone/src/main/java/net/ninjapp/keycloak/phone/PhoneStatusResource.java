package net.ninjapp.keycloak.phone;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.OPTIONS;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.keycloak.Config;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.services.resource.RealmResourceProvider;
import org.keycloak.services.resource.RealmResourceProviderFactory;

/**
 * Whether a customer can sign in with their phone right now:
 * GET /realms/{business}/phone-sign-in answers {"available":true|false}.
 * The web and the phone app ask it before offering the phone, so switching
 * WhatsApp on or off on the control panel shows or hides the phone sign-in
 * with no new build. It says nothing about anyone, so any page may ask it.
 */
public class PhoneStatusResource implements RealmResourceProvider {

    @Override
    public Object getResource() {
        return this;
    }

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response status() {
        boolean available = PhoneFormAuthenticatorFactory.sender().available();
        return open(Response.ok("{\"available\":" + available + "}"))
                .header("Cache-Control", "public, max-age=30")
                .build();
    }

    @OPTIONS
    public Response preflight() {
        return open(Response.noContent())
                .header("Access-Control-Allow-Methods", "GET, OPTIONS")
                .header("Access-Control-Max-Age", "86400")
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
            return new PhoneStatusResource();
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
