import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { myProfileKey, notificationPreferencesKey } from '@/api/keys'
import { usePhoneRule } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { normalizePhone } from '@/lib/phone'
import { changePassword, deleteAccount, getMyProfile, namePartsOf, updateProfile } from '@/lib/services/identity'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences,
} from '@/lib/services/notifications'
import { toast } from '@/lib/toast'
import { useInstallPrompt } from '@/features/install/public'

/**
 * The settings, as any theme draws them: the customer's notification choices (saved as they are
 * switched), installing the app (the native prompt, or the walkthrough where there is none), and the
 * profile itself: its name and phone, its password, deleting it. Saving says how it went.
 */
export function useSettingsPage() {
  const t = useT()
  const auth = useAuth()
  const queryClient = useQueryClient()
  const phoneRule = usePhoneRule()
  const { canInstall, install, isStandalone, isIos } = useInstallPrompt()
  const signedIn = auth.isAuthenticated
  const profile = auth.user?.profile

  const myProfile = useQuery({ queryKey: myProfileKey(), queryFn: getMyProfile, enabled: signedIn, retry: false })
  const preferences = useQuery({
    queryKey: notificationPreferencesKey(),
    queryFn: getNotificationPreferences,
    enabled: signedIn,
    retry: false,
  })

  const savePreferences = useMutation({
    mutationFn: updateNotificationPreferences,
    onMutate: async (next: NotificationPreferences) => {
      await queryClient.cancelQueries({ queryKey: notificationPreferencesKey() })
      queryClient.setQueryData(notificationPreferencesKey(), next)
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: notificationPreferencesKey() })
      toast.error(t('anErrorOccurred'))
    },
  })

  const removeAccount = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      toast.success(t('accountDeletedSuccessfully'))
      void auth.signoutRedirect()
    },
    onError: () => toast.error(t('failedToDeleteAccount')),
  })

  return {
    signedIn,
    /** The customer's notification choices, once read */
    preferences: signedIn ? (preferences.data ?? null) : null,
    setPreference: (key: keyof NotificationPreferences, on: boolean) => {
      if (preferences.data) savePreferences.mutate({ ...preferences.data, [key]: on })
    },
    /** Android: the native prompt. iOS: the share-sheet walkthrough. Neither once installed */
    installOffered: canInstall || (isIos && !isStandalone),
    /** Installs at once where the browser can; false where the walkthrough is the way */
    installNow: () => {
      if (!canInstall) return false
      void install()
      return true
    },
    phoneCountry: phoneRule.country,
    phonePlaceholder: phoneRule.placeholder,
    profileName: namePartsOf(myProfile.data, profile?.name || profile?.preferred_username),
    profilePhone: myProfile.data?.phoneNumber ?? '',
    /** Saves the name and phone; true when it went */
    saveProfile: async (first: string, last: string, phone: string) => {
      try {
        await updateProfile(first.trim(), last.trim(), normalizePhone(phone, phoneRule.country))
        toast.success(t('profileUpdatedSuccessfully'))
        void queryClient.invalidateQueries({ queryKey: myProfileKey() })
        return true
      } catch {
        toast.error(t('failedToUpdateProfile'))
        return false
      }
    },
    /** Sets a new password; true when it went */
    changePassword: async (password: string) => {
      try {
        await changePassword(password)
        toast.success(t('passwordChangedSuccessfully'))
        return true
      } catch {
        toast.error(t('failedToChangePassword'))
        return false
      }
    },
    deleteAccount: () => removeAccount.mutate(),
    deleting: removeAccount.isPending,
  }
}

export type SettingsPage = ReturnType<typeof useSettingsPage>
