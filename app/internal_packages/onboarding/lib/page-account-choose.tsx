import React from 'react';
import { localized } from 'mailspring-exports';
import { RetinaImg } from 'mailspring-component-kit';
import * as OnboardingActions from './onboarding-actions';
import AccountProviders from './account-providers';

export default class AccountChoosePage extends React.Component<{ account?: object }> {
  static displayName = 'AccountChoosePage';

  _renderProviders() {
    return AccountProviders.map(({ icon, displayName, provider }) => (
      <div
        key={provider}
        className={`provider ${provider}`}
        onClick={() => OnboardingActions.chooseAccountProvider(provider)}
      >
        <div className="icon-container">
          <RetinaImg name={icon} mode={RetinaImg.Mode.ContentPreserve} className="icon" />
        </div>
        <span className="provider-name">{displayName}</span>
      </div>
    ));
  }

  render() {
    return (
      <div className="page account-choose">
        <h2 aria-label="HOSTSTORM Mail" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 72, marginBottom: 18 }}>
          <RetinaImg name="hoststorm-wordmark.png" mode={RetinaImg.Mode.ContentPreserve} alt="HOSTSTORM" style={{ width: 236, height: 62 }} />
          <span style={{ fontSize: 28 }}>Mail</span>
        </h2><p style={{ color: '#666', marginBottom: 28 }}>Conecte suas contas. Detectamos automaticamente os servidores HOSTSTORM.</p>
        <div className="provider-list">{this._renderProviders()}</div>
      </div>
    );
  }
}
