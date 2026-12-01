import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react'
import { Fragment } from 'react'
import { COMMON_COPY } from '../copy/common'
import { useModalDialogLabel } from '../hooks/useModalDialogLabel'
import { APP_UPDATE_COPY } from './copy'
import type { Release } from './releases'
import './appUpdate.css'

const HALF_SHEET = { initialBreakpoint: 0.6, breakpoints: [0, 0.6, 1] }

const IONIC_SHEET_HANDLE = '.modal-handle'

function nameSheetHandle(event: CustomEvent) {
  const modal = event.target

  if (modal instanceof HTMLElement) {
    modal.shadowRoot?.querySelector(IONIC_SHEET_HANDLE)?.setAttribute('aria-label', APP_UPDATE_COPY.resizeSheet)
  }
}

interface WhatsNewSheetProps {
  isOpen: boolean
  releases: Release[]
  onClose: () => void
}

function ChangeList({ title, changes }: { title: string; changes: string[] }) {
  if (changes.length === 0) {
    return null
  }

  return (
    <IonItem>
      <IonLabel className="ion-text-wrap">
        <h3>{title}</h3>
        <ul className="release-changes">
          {changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      </IonLabel>
    </IonItem>
  )
}

export function WhatsNewSheet({ isOpen, releases, onClose }: WhatsNewSheetProps) {
  const dialogLabel = useModalDialogLabel(APP_UPDATE_COPY.whatsNew)

  return (
    <IonModal
      isOpen={isOpen}
      onDidPresent={nameSheetHandle}
      onDidDismiss={onClose}
      htmlAttributes={dialogLabel}
      {...HALF_SHEET}
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>{APP_UPDATE_COPY.whatsNew}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onClose}>{COMMON_COPY.close}</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {releases.map((release) => (
          <Fragment key={release.version}>
            <IonListHeader>
              <IonLabel>{APP_UPDATE_COPY.releaseTitle(release.version)}</IonLabel>
            </IonListHeader>
            <IonList inset>
              <ChangeList title={APP_UPDATE_COPY.features} changes={release.features} />
              <ChangeList title={APP_UPDATE_COPY.fixes} changes={release.fixes} />
            </IonList>
          </Fragment>
        ))}
      </IonContent>
    </IonModal>
  )
}
