package net.ninjapp.keycloak.phone;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import org.jboss.logging.Logger;
import org.keycloak.Config;

/**
 * Codes by WhatsApp, through Meta's own WhatsApp Business Cloud API: one
 * HTTPS call to the Graph API per code, no library and no one between us
 * and Meta (a reseller adds its own fee to Meta's price for every code).
 *
 * <p>The message is an authentication template, the kind Meta keeps for
 * codes: approved once in WhatsApp Manager under one name in Arabic and in
 * English, its body says the code and its button copies it. The customer's
 * language picks which. Meta prices it per message at the rate of the
 * customer's country; a WhatsApp Business account registered in Egypt pays
 * Egypt's rate for Egyptian numbers.
 *
 * <pre>
 * NINJA_PHONE_SENDER=whatsapp
 * NINJA_PHONE_WHATSAPP_PHONE_NUMBER_ID=123456789012345   (WhatsApp Manager, the sending number's id)
 * NINJA_PHONE_WHATSAPP_TOKEN=EAAG...                     (a system user's permanent token)
 * NINJA_PHONE_WHATSAPP_TEMPLATE=sign_in_code             (the approved authentication template)
 * NINJA_PHONE_WHATSAPP_LANGUAGE_AR=ar                    (its languages' codes, as approved)
 * NINJA_PHONE_WHATSAPP_LANGUAGE_EN=en
 * NINJA_PHONE_WHATSAPP_API_VERSION=v23.0
 * </pre>
 *
 * The test numbers stay with it when set (NINJA_PHONE_TEST_NUMBERS and
 * NINJA_PHONE_TEST_CODE): they take the fixed code and nothing is sent, so
 * the app stores' reviewers have a number to sign in with.
 */
final class WhatsAppSender implements CodeSender {
    private static final Logger LOG = Logger.getLogger(WhatsAppSender.class);
    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    private final URI endpoint;
    private final String token;
    private final String template;
    private final String arabic;
    private final String english;
    private final CodeSender tests;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();

    WhatsAppSender(URI endpoint, String token, String template, String arabic, String english, CodeSender tests) {
        this.endpoint = endpoint;
        this.token = token;
        this.template = template;
        this.arabic = arabic;
        this.english = english;
        this.tests = tests;
    }

    static CodeSender from(Config.Scope config) {
        String numberId = CodeSender.setting(config, "whatsapp-phone-number-id", "");
        String token = CodeSender.setting(config, "whatsapp-token", "");
        String template = CodeSender.setting(config, "whatsapp-template", "sign_in_code");
        String version = CodeSender.setting(config, "whatsapp-api-version", "v23.0");
        String arabic = CodeSender.setting(config, "whatsapp-language-ar", "ar");
        String english = CodeSender.setting(config, "whatsapp-language-en", "en");
        if (!numberId.matches("[0-9]+") || token.isEmpty() || !template.matches("[a-z0-9_]+")
                || !version.matches("v[0-9]+\\.[0-9]+") || !arabic.matches("[A-Za-z_]+") || !english.matches("[A-Za-z_]+")) {
            LOG.warn("The WhatsApp phone sender needs whatsapp-phone-number-id, whatsapp-token and a template name: the phone sign-in is off");
            return new None();
        }
        // Test numbers alongside, only when both are set; otherwise none
        boolean withTests = !CodeSender.setting(config, "test-numbers", "").isEmpty() && !CodeSender.setting(config, "test-code", "").isEmpty();
        CodeSender tests = withTests ? Test.from(config) : new None();
        LOG.infof("Phone sign-in codes go by WhatsApp (template %s)", template);
        return new WhatsAppSender(URI.create("https://graph.facebook.com/" + version + "/" + numberId + "/messages"),
                token, template, arabic, english, tests);
    }

    @Override
    public boolean available() {
        return true;
    }

    @Override
    public String codeFor(String number, String random) {
        String test = tests.codeFor(number, random);
        return test != null ? test : random;
    }

    @Override
    public boolean send(String number, String code, String locale) {
        if (tests.codeFor(number, code) != null) {
            return tests.send(number, code, locale);
        }
        String to = number.replaceAll("[^0-9]", "");
        if (to.isEmpty() || !code.matches("[0-9]+")) {
            return false;
        }
        HttpRequest request = HttpRequest.newBuilder(endpoint)
                .timeout(TIMEOUT)
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body(to, code, language(locale))))
                .build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 == 2) {
                return true;
            }
            // Meta's error says why (the template not approved yet, the number not on WhatsApp, the token
            // expired); never the token, and only the start of it
            String said = response.body() == null ? "" : response.body();
            LOG.warnf("WhatsApp did not take a sign-in code (%d): %s", response.statusCode(), said.length() > 400 ? said.substring(0, 400) : said);
            return false;
        } catch (java.io.IOException e) {
            LOG.warnf("WhatsApp could not be reached for a sign-in code: %s", e.getMessage());
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private String language(String locale) {
        return locale != null && locale.toLowerCase(java.util.Locale.ROOT).startsWith("en") ? english : arabic;
    }

    /**
     * The template message: the code in the body, and again as the copy
     * button's value, which an authentication template's button requires.
     * Every value is digits or a checked name, so nothing needs escaping.
     */
    static String body(String to, String code, String language, String template) {
        return "{\"messaging_product\":\"whatsapp\",\"recipient_type\":\"individual\",\"to\":\"" + to + "\","
                + "\"type\":\"template\",\"template\":{\"name\":\"" + template + "\",\"language\":{\"code\":\"" + language + "\"},"
                + "\"components\":["
                + "{\"type\":\"body\",\"parameters\":[{\"type\":\"text\",\"text\":\"" + code + "\"}]},"
                + "{\"type\":\"button\",\"sub_type\":\"url\",\"index\":\"0\",\"parameters\":[{\"type\":\"text\",\"text\":\"" + code + "\"}]}"
                + "]}}";
    }

    private String body(String to, String code, String language) {
        return body(to, code, language, template);
    }
}
