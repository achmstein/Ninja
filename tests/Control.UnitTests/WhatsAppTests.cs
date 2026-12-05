using Ninja.Control.API.Model;
using Ninja.Control.API.Platform;

namespace Control.UnitTests;

[TestClass]
public class WhatsAppTests
{
    [TestMethod]
    public void Keycloak_presents_the_key_the_deploy_derives_from_the_encryption_key()
    {
        // printf '%s' "phone-sender:abc" | sha256sum, as deploy-platform.yml writes it
        Assert.AreEqual("1197b5acfd8169c581b46faab96b1cc5509eca763584fd2c42bd56c278d0524c", PhoneSenderKey.For("abc"));
        Assert.IsTrue(PhoneSenderKey.Matches(PhoneSenderKey.For("abc"), "abc"));
        Assert.IsFalse(PhoneSenderKey.Matches(PhoneSenderKey.For("other"), "abc"));
        Assert.IsFalse(PhoneSenderKey.Matches(null, "abc"));
        Assert.IsFalse(PhoneSenderKey.Matches(PhoneSenderKey.For(""), null), "no encryption key, no way in");
    }

    [TestMethod]
    public void A_code_goes_as_the_authentication_template_in_the_customer_s_language_with_its_copy_button()
    {
        var settings = new WhatsAppSettings { Template = "sign_in_code", LanguageAr = "ar", LanguageEn = "en_US" };
        var arabic = WhatsAppSender.Message(settings, "201012345678", "654321", "ar").ToJsonString();
        var english = WhatsAppSender.Message(settings, "201012345678", "654321", "en").ToJsonString();

        Assert.Contains("\"to\":\"201012345678\"", arabic);
        Assert.Contains("\"name\":\"sign_in_code\"", arabic);
        Assert.Contains("\"code\":\"ar\"", arabic);
        Assert.Contains("\"code\":\"en_US\"", english);
        Assert.Contains("{\"type\":\"button\",\"sub_type\":\"url\",\"index\":\"0\",\"parameters\":[{\"type\":\"text\",\"text\":\"654321\"}]}", arabic);
        Assert.Contains("{\"type\":\"body\",\"parameters\":[{\"type\":\"text\",\"text\":\"654321\"}]}", arabic);
    }

    [TestMethod]
    public void A_number_goes_to_WhatsApp_as_its_digits_and_Meta_s_refusal_reads_as_its_own_words()
    {
        Assert.AreEqual("201012345678", WhatsAppSender.Recipient("+20 101 234 5678"));
        Assert.IsNull(WhatsAppSender.Recipient("123"));
        Assert.AreEqual("(#132001) Template name does not exist in the translation: sign_in_code (ar)",
            WhatsAppSender.MetaError("{\"error\":{\"message\":\"(#132001) Template name does not exist in the translation\",\"error_data\":{\"details\":\"sign_in_code (ar)\"}}}"));
        Assert.IsNull(WhatsAppSender.MetaError(""));
    }

    [TestMethod]
    public void Codes_go_out_only_when_switched_on_with_a_number_and_a_token()
    {
        Assert.IsFalse(new WhatsAppSettings { Enabled = true, PhoneNumberId = "123456789012345" }.Ready);
        Assert.IsFalse(new WhatsAppSettings { PhoneNumberId = "123456789012345", Token = "EAAG" }.Ready);
        Assert.IsTrue(new WhatsAppSettings { Enabled = true, PhoneNumberId = "123456789012345", Token = "EAAG" }.Ready);
    }
}
