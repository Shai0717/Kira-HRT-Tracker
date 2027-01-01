import { isPlausibleBodyWeightKG } from '../../logic';
import React, { useState, useEffect } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { useDialog } from '../contexts/DialogContext';
import { HeaderBack } from '../ui/proto';

interface WeightSettingsProps {
    weight: number;
    onSave: (weight: number) => void;
    onBack: () => void;
    embedded?: boolean;
}

const WeightSettings: React.FC<WeightSettingsProps> = ({ weight, onSave, onBack, embedded = false }) => {
    const { t } = useTranslation();
    const { showDialog } = useDialog();
    const [weightStr, setWeightStr] = useState(weight.toString());

    useEffect(() => {
        setWeightStr(weight.toString());
    }, [weight]);

    const handleSave = () => {
        const val = parseFloat(weightStr);
        if (isPlausibleBodyWeightKG(val)) {
            onSave(val);
            onBack();
        } else {
            showDialog('alert', t('error.nonPositive'));
        }
    };

    return (
        <div
            className={embedded ? undefined : 'pg on'}
            style={embedded
                ? { display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }
                : { maxWidth: 720, marginInline: 'auto', width: '100%' }}
        >
            {!embedded && <HeaderBack title={t('status.weight')} onBack={onBack} backLabel={t('core.back')} />}

            <form
                id={embedded ? 'quick-weight-form' : undefined}
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSave();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}
            >
                <div className="lf-hero" style={embedded ? { gap: 4, padding: '16px 20px' } : { gap: 6 }}>
                    {!embedded && <span className="l">{t('status.weight')}</span>}
                    <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6 }}>
                        <input
                            type="number"
                            inputMode="decimal"
                            value={weightStr}
                            onChange={(e) => setWeightStr(e.target.value)}
                            className="lf-num"
                            style={embedded
                                ? { width: `${Math.max(1.8, weightStr.length + 0.15)}ch`, minWidth: 0, flex: 'none' }
                                : { width: 170 }}
                            placeholder="0.0"
                            aria-label={t('status.weight')}
                            autoFocus
                        />
                        <span style={{ fontSize: 20, fontWeight: 800, opacity: .85 }}>kg</span>
                    </span>
                    <span className="s" style={{ fontSize: 12.5, opacity: .8 }}>{t('modal.weight.desc')}</span>
                </div>

                {!embedded && (
                    <button type="submit" className="btn" style={{ height: 52 }}>
                        {t('btn.save')}
                    </button>
                )}
            </form>
        </div>
    );
};

export default WeightSettings;
