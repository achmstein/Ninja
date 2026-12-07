package net.ninjapp.keycloak.phone;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import org.jboss.logging.Logger;
import org.keycloak.Config;

/**
 * Codes sent by the platform's control plane, by WhatsApp as its panel's
 * WhatsApp tab is set (Control.API's Platform/WhatsApp.cs): the sending
 * number, its token and the template live there and change without a
 * deploy, and the panel counts the codes of each business. Keycloak only asks
 * whether codes can go out at all and hands each one over.
 *
 * <pre>
 * NINJA_PHONE_SENDER=control
 * NINJA_PHONE_CONTROL_URL=http://control-api:8080        (the default)
 * NINJA_PHONE_CONTROL_KEY=...                            (the deploy derives it from the platform's encryption key)
 * </pre>
 *
 * The test numbers stay with it when set (NINJA_PHONE_TEST_NUMBERS and
 * NINJA_PHONE_TEST_CODE): they take the fixed code and nothing is sent, so
 * the app stores' reviewers have a number to sign in with, whether WhatsApp
 * is on or not.
 */
final class ControlSender implements CodeSender {
    private static final Logger LOG = Logger.getLogger(ControlSender.class);
    private static final Duration TIMEOUT = Duration.ofSeconds(12);
    /** How long Control's answer to "can codes go out" is kept: a switch on the panel reaches sign-in within it. */
    private static final long STATUS_KEPT_MS = 30_000;

    private final String base;
    private final String key;
    private final CodeSender tests;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    private volatile boolean ready;
    private volatile long readyAt;

    ControlSender(String base, String key, CodeSender tests) {
        this.base = base;
        this.key = key;
        this.tests = tests;
    }

    static CodeSender from(Config.Scope config) {
        String base = CodeSender.setting(config, "control-url", "http://control-api:8080").replaceAll("/+$", "");
        String key = CodeSender.setting(config, "control-key", "");
        if (!base.matches("https?://[A-Za-z0-9.:-]+") || !key.matches("[0-9a-f]{64}")) {
            LOG.warn("The control phone sender needs control-url and a control-key: the phone sign-in is off");
            return new None();
        }
        boolean withTests = !CodeSender.setting(config, "test-numbers", "").isEmpty() && !CodeSender.setting(config, "test-code", "").isEmpty();
        CodeSender tests = withTests ? Test.from(config) : new None();
        LOG.infof("Phone sign-in codes go through the control plane at %s", base);
        return new ControlSender(base, key, tests);
    }

    /** Whether WhatsApp is on at the control plane (asked at most every half minute), or there are test numbers. */
    @Override
    public boolean available() {
        return tests.available() || whatsAppOn();
    }

    /** Put to customers only while WhatsApp can send to any number: test numbers are not a way to reach them */
    @Override
    public boolean offered() {
        return whatsAppOn();
    }

    private boolean whatsAppOn() {
        long now = System.currentTimeMillis();
        if (now - readyAt < STATUS_KEPT_MS) {
            return ready;
        }
        boolean on = false;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(base + "/phone/v1/status"))
                    .timeout(Duration.ofSeconds(5))
                    .header("Authorization", "Bearer " + key)
                    .GET()
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            on = response.statusCode() == 200 && response.body() != null && response.body().replace(" ", "").contains("\"ready\":true");
            if (response.statusCode() != 200) {
                LOG.warnf("The control plane did not say whether codes can go out (%d)", response.statusCode());
            }
        } catch (java.io.IOException e) {
            LOG.warnf("The control plane could not be asked whether codes can go out: %s", e.getMessage());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        ready = on;
        readyAt = now;
        return on;
    }

    @Override
    public String codeFor(String number, String random) {
        String test = tests.codeFor(number, random);
        if (test != null) {
            return test;
        }
        return whatsAppOn() ? random : null;
    }

    @Override
    public boolean send(String realm, String number, String code, String locale) {
        if (tests.codeFor(number, code) != null) {
            return tests.send(realm, number, code, locale);
        }
        String body = "{\"realm\":" + quoted(realm) + ",\"number\":" + quoted(number)
                + ",\"code\":" + quoted(code) + ",\"locale\":" + quoted(locale) + "}";
        HttpRequest request = HttpRequest.newBuilder(URI.create(base + "/phone/v1/codes"))
                .timeout(TIMEOUT)
                .header("Authorization", "Bearer " + key)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 == 2) {
                return true;
            }
            String said = response.body() == null ? "" : response.body();
            LOG.warnf("A sign-in code was not sent (%d): %s", response.statusCode(), said.length() > 400 ? said.substring(0, 400) : said);
            if (response.statusCode() == 503) {
                // Switched off on the panel: the phone stops being offered until it is on again
                ready = false;
                readyAt = System.currentTimeMillis();
            }
            return false;
        } catch (java.io.IOException e) {
            LOG.warnf("The control plane could not be reached to send a sign-in code: %s", e.getMessage());
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    /** A JSON string: only quotes, backslashes and control characters need escaping in what is sent here. */
    static String quoted(String value) {
        if (value == null) {
            return "null";
        }
        StringBuilder out = new StringBuilder("\"");
        for (char c : value.toCharArray()) {
            if (c == '"' || c == '\\') {
                out.append('\\').append(c);
            } else if (c < 0x20) {
                out.append(String.format("\\u%04x", (int) c));
            } else {
                out.append(c);
            }
        }
        return out.append('"').toString();
    }
}
