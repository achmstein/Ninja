import { useState } from 'react'
import { BellRing, Download, KeyRound, Loader2, Megaphone, Pencil, Trash2 } from 'lucide-react'
import { Switch } from '@ninja/ui/switch'
import { useT } from '@/lib/i18n'
import { formatPhone } from '@/lib/phone'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { SectionLabel } from '@/components/ninja/page/parts'
import { TileButton, TileGroup, TileRow } from '@/components/ninja/page/tile-row'
import { NameFields } from '@/features/auth/public'
import { InstallDialog } from '@/features/install/public'
import { passwordProblem, profileProblem } from '../profile-rules'
import type { SettingsPage } from '../use-settings-page'
import { LanguageSwitch } from './language-switch'
import { ThemeSwitch } from './theme-switch'

/** Ninja's settings: notifications as rows with switches, like the app; appearance; the profile */
export function SettingsScreen(page: SettingsPage) {
  const t = useT()
  const [editOpen, setEditOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [installOpen, setInstallOpen] = useState(false)

  return (
    <NinjaPage title={t('settings')} back='/profile' push='settings'>
      <Rise className='flex flex-col gap-5'>
        {/* Notifications: rows with switches, like the app */}
        {page.preferences && (
          <RiseItem className='flex flex-col gap-2'>
            <SectionLabel>{t('notifications')}</SectionLabel>
            <TileGroup>
              <TileRow
                icon={BellRing}
                label={t('orderStatusUpdates')}
                trailing={
                  <Switch
                    checked={page.preferences.orderStatusUpdates}
                    onCheckedChange={(checked) => page.setPreference('orderStatusUpdates', checked)}
                  />
                }
              />
              <TileRow
                icon={Megaphone}
                label={t('promotionsAndOffers')}
                trailing={
                  <Switch
                    checked={page.preferences.promotionsAndOffers}
                    onCheckedChange={(checked) => page.setPreference('promotionsAndOffers', checked)}
                  />
                }
              />
            </TileGroup>
          </RiseItem>
        )}

        <RiseItem className='flex flex-col gap-2'>
          <SectionLabel>{t('appearance')}</SectionLabel>
          <TileGroup>
            <ThemeSwitch />
            <LanguageSwitch />
            {/* Android: the native prompt. iOS: the share-sheet walkthrough.
                Nothing once installed, or where neither route exists */}
            {page.installOffered && (
              <TileButton
                icon={Download}
                label={t('installApp')}
                onClick={() => {
                  if (!page.installNow()) setInstallOpen(true)
                }}
              />
            )}
          </TileGroup>
        </RiseItem>

        {/* The profile itself: edit it, its password, delete it. Named as the
            tab is, never "account": that word is the house tab's */}
        {page.signedIn && (
          <RiseItem className='flex flex-col gap-2'>
            <SectionLabel>{t('profile')}</SectionLabel>
            <TileGroup>
              <TileButton icon={Pencil} label={t('updateProfile')} onClick={() => setEditOpen(true)} />
              <TileButton icon={KeyRound} label={t('changePassword')} onClick={() => setPasswordOpen(true)} />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <TileButton icon={Trash2} label={t('deleteAccount')} destructive disabled={page.deleting} />
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('deleteAccountQuestion')}</AlertDialogTitle>
                    <AlertDialogDescription>{t('cannotBeUndone')}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                      className='bg-destructive hover:bg-destructive/90 text-white'
                      onClick={page.deleteAccount}
                    >
                      {t('delete')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </TileGroup>
          </RiseItem>
        )}
      </Rise>

      <UpdateProfileDialog open={editOpen} onOpenChange={setEditOpen} page={page} />
      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} change={page.changePassword} />
      <InstallDialog open={installOpen} onOpenChange={setInstallOpen} />
    </NinjaPage>
  )
}

function UpdateProfileDialog({
  open,
  onOpenChange,
  page,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  page: SettingsPage
}) {
  const t = useT()
  const initialName = page.profileName
  const initialPhone = page.profilePhone
  const [first, setFirst] = useState(initialName[0])
  const [last, setLast] = useState(initialName[1])
  const country = page.phoneCountry
  // A mobile as the business's country writes one; none until the tenant's locale lands
  const phonePlaceholder = page.phonePlaceholder

  // Shown the local way; read however it is typed or a phone's autofill hands it over
  const [phone, setPhone] = useState(() => formatPhone(initialPhone, country))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    const problem = profileProblem(first, last, phone, country)
    setError(problem && t(problem))
    if (problem) return
    setSaving(true)
    const saved = await page.saveProfile(first, last, phone)
    setSaving(false)
    if (saved) onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (o) {
          setFirst(initialName[0])
          setLast(initialName[1])
          setPhone(formatPhone(initialPhone, country))
          setError(null)
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('updateProfile')}</DialogTitle>
        </DialogHeader>
        <div className='flex flex-col gap-4'>
          <NameFields idPrefix='profile' first={first} last={last} onFirst={setFirst} onLast={setLast} />
          <div className='space-y-2'>
            <Label htmlFor='profilePhone'>{t('phoneNumber')}</Label>
            <Input
              id='profilePhone'
              type='tel'
              inputMode='tel'
              autoComplete='tel'
              dir='ltr'
              // a number reads left to right, but lines up with the other fields: right-aligned in Arabic
              className='rtl:text-right'
              placeholder={phonePlaceholder || undefined}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          {error && <p className='text-destructive text-note'>{error}</p>}
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className='me-2 h-4 w-4 animate-spin' />}
            {t('done')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ChangePasswordDialog({
  open,
  onOpenChange,
  change,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  change: SettingsPage['changePassword']
}) {
  const t = useT()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    const problem = passwordProblem(password, confirm)
    setError(problem && t(problem))
    if (problem) return
    setSaving(true)
    const changed = await change(password)
    setSaving(false)
    if (!changed) return
    setPassword('')
    setConfirm('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('changePassword')}</DialogTitle>
        </DialogHeader>
        <div className='flex flex-col gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='newPassword'>{t('newPassword')}</Label>
            <Input
              id='newPassword'
              type='password'
              placeholder={t('enterNewPassword')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='confirmPassword'>{t('confirmPassword')}</Label>
            <Input
              id='confirmPassword'
              type='password'
              placeholder={t('confirmYourPassword')}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          {error && <p className='text-destructive text-note'>{error}</p>}
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className='me-2 h-4 w-4 animate-spin' />}
            {t('done')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
