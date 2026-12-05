<#import "footer.ftl" as loginFooter>
<#--
  The page frame every login-flow template renders into: the business's mark and
  name above a shadcn-style card, in the platform's slate palette. One theme
  serves every realm: the realm's display name is the business's name and its
  HTML display name is the business's mark (the control plane points it at the
  tenant's icon). Light or dark
  follows the app the user came from (the `theme` query parameter on the
  redirect, remembered in a cookie for the later pages of the flow), then
  the system preference. Language follows `ui_locales`.
-->
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<#-- The customer's apps (the web app, the phone app) get their pages drawn as the app is: a full
     screen under a top bar, the app's title, fields and fonts, the action at the thumb. The staff's
     keep the card. By the client that sent the customer here, so one theme serves both -->
<#assign appLook = (client?? && ['client-web', 'mobile-app', 'webapp']?seq_contains(client.clientId))>
<!DOCTYPE html>
<html class="${properties.kcHtmlClass!}" lang="${lang}"<#if realm.internationalizationEnabled> dir="${(locale.rtl)?then('rtl','ltr')}"</#if>>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <meta name="robots" content="noindex, nofollow">
    <title>${msg("loginTitle",(realm.displayName!'')?trim)}</title>
    <#-- The platform's N tile (the N of its display face, traced: a favicon
         cannot load a web font); the business's own icon is what the header shows -->
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2318181b'/%3E%3Cpath d='M49.03 14.8Q49.03 14.8 49.03 15.77Q49.03 16.74 48.99 18.44Q48.96 20.13 48.88 22.42Q48.81 24.72 48.68 27.38Q48.55 30.05 48.35 32.93Q48.16 35.82 47.85 38.69Q47.55 41.56 47.16 44.29Q46.78 47.02 46.24 49.35L41.61 49.54Q40.4 47.72 38.9 45.42Q37.39 43.12 35.76 40.58Q34.12 38.05 32.44 35.42Q30.75 32.79 29.2 30.32Q25.54 24.52 21.66 18.36Q21.54 24.96 21.49 30.92Q21.47 33.47 21.47 36.11Q21.47 38.75 21.48 41.2Q21.49 43.65 21.55 45.76Q21.61 47.87 21.71 49.35L16.55 50Q16.16 47.96 15.89 45.37Q15.62 42.78 15.44 39.92Q15.26 37.05 15.16 34.08Q15.07 31.12 15.02 28.3Q14.92 21.73 15.02 14.75L24.69 14L42.02 44.08Q42.29 40.93 42.34 37.31Q42.39 33.68 42.25 29.83Q42.12 25.98 41.81 22.02Q41.49 18.07 41.03 14.24Z' fill='%23fafafa'/%3E%3C/svg%3E">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Cairo:wght@400;500;600;700<#if appLook>&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700</#if><#if realm.name == 'ninja'>&family=Original+Surfer</#if>&display=swap" rel="stylesheet">
    <#if properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <#-- Versioned: Keycloak's resource path never changes when the
                 theme does, and browsers keep the stylesheet for 30 days -->
            <link href="${url.resourcesPath}/${style}?v=${properties.themeVersion!'1'}" rel="stylesheet">
        </#list>
    </#if>
    <#-- The business's colours, after the theme's own so they win: from the business's
         API host, which the header's mark already comes from (the control plane
         stamps the mark as <img src="{api}/api/tenant/icons/…">). A realm with
         no such mark (the platform's, the hub) keeps the platform's palette. -->
    <#if (realm.displayNameHtml)?has_content && realm.displayNameHtml?contains('/api/tenant/icons/')>
        <#assign brandApi = realm.displayNameHtml?keep_after('src="')?keep_before('/api/tenant/icons/')>
        <#if brandApi?starts_with('https://') || brandApi?starts_with('http://')>
            <link href="${brandApi}/api/tenant/login.css" rel="stylesheet">
        </#if>
    </#if>
    <script>
        // Before first paint: the theme the app asked for, else the one
        // remembered earlier in this flow, else the system preference
        (function () {
            var asked = new URLSearchParams(location.search).get('theme');
            var theme = asked === 'light' || asked === 'dark' ? asked : null;
            if (theme) {
                document.cookie = 'nj_theme=' + theme + '; path=/; max-age=3600; SameSite=Lax';
            } else {
                var saved = document.cookie.match(/(?:^|; )nj_theme=(light|dark)/);
                theme = saved ? saved[1] : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
            }
            document.documentElement.dataset.theme = theme;
        })();
    </script>
    <script type="importmap">
        {
            "imports": {
                "rfc4648": "${url.resourcesCommonPath}/vendor/rfc4648/rfc4648.js"
            }
        }
    </script>
    <#if properties.scripts?has_content>
        <#list properties.scripts?split(' ') as script>
            <script src="${url.resourcesPath}/${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <#if scripts??>
        <#list scripts as script>
            <script src="${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="module" src="${url.resourcesPath}/js/passwordVisibility.js"></script>
    <script type="module" src="${url.resourcesPath}/js/guest-details.js?v=${properties.themeVersion!'1'}"></script>
    <script type="module">
        import { startSessionPolling } from "${url.resourcesPath}/js/authChecker.js";
        startSessionPolling("${url.ssoLoginInOtherTabsUrl?no_esc}");
    </script>
    <script type="module">
        // A social button may be pressed once; the second press is ignored
        document.addEventListener("click", (event) => {
            const link = event.target.closest("a[data-once-link]");
            if (!link) return;
            if (link.getAttribute("aria-disabled") === "true") {
                event.preventDefault();
                return;
            }
            const { disabledClass } = link.dataset;
            if (disabledClass) link.classList.add(...disabledClass.trim().split(/\s+/));
            link.setAttribute("role", "link");
            link.setAttribute("aria-disabled", "true");
        });
        // A form is sent once. Each page's code works one time: a second send (a double tap, the keyboard's Go and a
        // tap) arrives after the first has moved the sign-in on, and Keycloak answers it "Page has expired". The
        // buttons are not disabled (a disabled button drops its name, and some pages tell submit from cancel by it);
        // the second send is simply not made, and a page brought back from the browser's cache sends again
        document.addEventListener("submit", (event) => {
            const form = event.target;
            if (form.dataset.sent) {
                event.preventDefault();
                return;
            }
            form.dataset.sent = "1";
            form.setAttribute("aria-busy", "true");
        });
        window.addEventListener("pageshow", (event) => {
            if (!event.persisted) return;
            document.querySelectorAll("form[data-sent]").forEach((form) => {
                delete form.dataset.sent;
                form.removeAttribute("aria-busy");
            });
        });
    </script>
    <#if authenticationSession??>
        <script type="module">
            import { checkAuthSession } from "${url.resourcesPath}/js/authChecker.js";
            checkAuthSession("${authenticationSession.authSessionIdHash}");
        </script>
    </#if>
</head>

<#-- A customer's first sign-in page, where the business has Google or Apple on: those alone, no email
     and password and no sign-up by email. An account met again later (linking Google to an account
     made with an email before) still asks its password, so that page keeps its form -->
<#assign socialOnly = appLook && (pageId!'') == 'login' && social?? && (social.providers)?has_content
    && !(auth?has_content && auth.showUsername())>
<body class="${properties.kcBodyClass!} ${bodyClass}<#if appLook> nj-app</#if><#if socialOnly> nj-social-only</#if>" data-page-id="login-${pageId}">
<main class="nj-page">
    <#-- The platform's own realm gets the platform's brand: its N tile and
         its lowercase wordmark in the display face. Every business realm keeps
         its own mark and name, in the UI face. -->
    <#assign platformRealm = (realm.name == 'ninja')>
    <header class="nj-brand<#if platformRealm> nj-brand-platform</#if>">
        <#-- In the app's look, the business's own drawing alone at the head of the page, as its app's
             header shows it: the wordmark or the logo, from the business's sign-in sheet (--nj-logo,
             /api/tenant/login.css), else its icon. No name beside it: the drawing is the name -->
        <#if appLook && brandApi?? && (brandApi?starts_with('https://') || brandApi?starts_with('http://'))>
            <span class="nj-logo" role="img" aria-label="${(realm.displayName!'')?trim}" style="--nj-icon: url('${brandApi}/api/tenant/icons/icon-192.png')"></span>
        <#else>
        <#-- Keycloak hands back the display name when no HTML one is set, so a
             realm the control plane did not stamp gets a tile with its initial.
             The HTML is the platform's own (an <img> at the tenant's icon), so
             it is trusted as written. -->
        <#if (realm.displayNameHtml)?has_content && realm.displayNameHtml != realm.displayName>
            <div class="nj-mark">${realm.displayNameHtml?no_esc}</div>
        <#elseif realm.displayName?trim?has_content>
            <div class="nj-mark nj-mark-tile" aria-hidden="true">${realm.displayName?trim[0..0]?upper_case}</div>
        </#if>
        <#if !appLook><span class="nj-brand-name"><#if platformRealm>${(realm.displayName!'')?trim?lower_case}<#else>${(realm.displayName!'')?trim}</#if></span></#if>
        </#if>
    </header>

    <section class="nj-card">
        <div class="nj-card-header">
            <h1 class="nj-title" id="kc-page-title"><#nested "header"></h1>
        </div>

        <div class="nj-card-body">
            <#-- A flow past its first step shows who is signing in, with a way to start over -->
            <#if auth?has_content && auth.showUsername() && !auth.showResetCredentials()>
                <div class="nj-field">
                    <label class="nj-label" for="kc-attempted-username"><#if !realm.loginWithEmailAllowed>${msg("username")}<#elseif !realm.registrationEmailAsUsername>${msg("usernameOrEmail")}<#else>${msg("email")}</#if></label>
                    <div class="nj-input-group">
                        <input id="kc-attempted-username" class="nj-input nj-input-readonly" value="${auth.attemptedUsername}" readonly>
                        <a id="reset-login" class="nj-toggle" href="${url.loginRestartFlowUrl}" aria-label="${msg('restartLoginTooltip')}" title="${msg('restartLoginTooltip')}">
                            <i class="nj-icon nj-restart" aria-hidden="true"></i>
                        </a>
                    </div>
                </div>
                <#nested "show-username">
            </#if>

            <#if displayRequiredFields>
                <p class="nj-note"><span class="nj-required">*</span> ${msg("requiredFields")}</p>
            </#if>

            <#-- App-initiated actions should not see warnings about the need to complete the action -->
            <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
                <div class="${properties.kcAlertClass!} nj-alert-${message.type}" role="alert">
                    <span class="nj-alert-icon" aria-hidden="true"></span>
                    <span class="${properties.kcAlertTitleClass!} kc-feedback-text">${kcSanitize(message.summary)?no_esc}</span>
                </div>
            </#if>

            <#nested "form">

            <#if auth?has_content && auth.showTryAnotherWayLink()>
                <form id="kc-select-try-another-way-form" action="${url.loginAction}" method="post" novalidate="novalidate">
                    <input type="hidden" name="tryAnotherWay" value="on"/>
                    <a id="try-another-way" href="javascript:document.forms['kc-select-try-another-way-form'].requestSubmit()"
                       class="nj-button nj-button-outline nj-button-block nj-mt">
                        ${kcSanitize(msg("doTryAnotherWay"))?no_esc}
                    </a>
                </form>
            </#if>

            <#nested "socialProviders">

            <#if displayInfo>
                <div id="kc-info" class="nj-info">
                    <div id="kc-info-wrapper">
                        <#nested "info">
                    </div>
                </div>
            </#if>
        </div>
    </section>

    <footer class="nj-footer">
        <#if realm.internationalizationEnabled && locale.supported?size gt 1>
            <nav class="nj-lang" aria-label="${msg("languages")}">
                <#list locale.supported as l>
                    <#if l.languageTag == locale.currentLanguageTag>
                        <span class="nj-lang-current" aria-current="true">${l.label}</span>
                    <#else>
                        <a class="nj-lang-link" href="${l.url}" hreflang="${l.languageTag}">${l.label}</a>
                    </#if>
                </#list>
            </nav>
        </#if>
        <@loginFooter.content/>
    </footer>
</main>
</body>
</html>
</#macro>
