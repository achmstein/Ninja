package net.ninjapp.keycloak.phone;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.OPTIONS;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.keycloak.Config;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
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
