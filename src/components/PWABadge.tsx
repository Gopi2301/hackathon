import './PWABadge.css'
import { useRegisterSW } from 'virtual:pwa-register/react'

function PWABadge() {
    const {
        offlineReady: [offlineReady, setOfflineReady],
        needRefresh: [needRefresh, setNeedRefresh],
        updateServiceWorker,
    } = useRegisterSW({
        onRegistered(r: ServiceWorkerRegistration | undefined) {
            // eslint-disable-next-line no-console
            console.log('SW Registered: ' + r)
        },
        onRegisterError(error: any) {
            // eslint-disable-next-line no-console
            console.log('SW registration error', error)
        },
    })

    const close = () => {
        setOfflineReady(false)
        setNeedRefresh(false)
    }

    return (
        <div className="PWA-Badge" aria-labelledby="toast-desc" role="alert">
            {(offlineReady || needRefresh) && (
                <div className="PWA-Toast">
                    <div className="PWA-Message">
                        <span id="toast-desc">
                            {offlineReady
                                ? 'App ready to work offline'
                                : 'New content available, click on reload button to update.'}
                        </span>
                    </div>
                    <div className="PWA-Buttons">
                        {needRefresh && (
                            <button className="PWA-Toast-Button" onClick={() => updateServiceWorker(true)}>
                                Reload
                            </button>
                        )}
                        <button className="PWA-Toast-Button" onClick={() => close()}>
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default PWABadge
