import React, { useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon';
import Switch from '../components/Switch';
import { ColorPickerSheet } from '../components/ColorPickerSheet';
import { Check, Palette, Sparkles } from '../icons';
import { useTranslation } from '../contexts/LanguageContext';
import { AppTheme, ChartStyle, KEY_COLOR_PRESETS, KeyColor, LandscapeNavSide } from '../constants';
import {
    applyMaterialTheme,
    getAndroidDynamicSeedColor,
    getSwatchTriad,
    isAndroidDynamicColorSupported,
    isCustomHexColor,
    resolveSeedHex,
} from '../utils/materialTheme';
import { ConnectedButtonGroup, HeaderBack, SegmentedList, SegmentedListItem } from '../ui/proto';

interface AppearanceSettingsProps {
    theme: AppTheme;
    setTheme: (theme: AppTheme) => void;
    keyColor: KeyColor;
    setKeyColor: (color: KeyColor) => void;
    /** How the overview chart draws the primary series. */
    chartStyle: ChartStyle;
    setChartStyle: (s: ChartStyle) => void;
    /** Whether E2/T readings show a decimal place. */
    readingDecimals: boolean;
    setReadingDecimals: (v: boolean) => void;
    showHomeNextDose: boolean;
    setShowHomeNextDose: (v: boolean) => void;
    showHomeChart: boolean;
    setShowHomeChart: (v: boolean) => void;
    showHomeRecentDoses: boolean;
    setShowHomeRecentDoses: (v: boolean) => void;
    landscapeNavSide: LandscapeNavSide;
    setLandscapeNavSide: (side: LandscapeNavSide) => void;
    embedded?: boolean;
    hideThemePicker?: boolean;
    onBack: () => void;
}

/** The chart's draw styles, in display order — see `ChartStyle`. */
const CHART_STYLES: readonly ChartStyle[] = ['line', '1d'];
const LANDSCAPE_NAV_SIDES: readonly LandscapeNavSide[] = ['left', 'right'];

const TriSwatch: React.FC<{
    top: string;
    bl: string;
    br: string;
    selected: boolean;
    label: string;
    onClick: () => void;
}> = ({ top, bl, br, selected, label, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={selected}
        style={{
            position: 'relative',
            width: 38,
            height: 38,
            padding: 0,
            borderRadius: '50%',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: selected
                ? '0 0 0 2px var(--sc), 0 0 0 3.5px var(--pri)'
                : 'inset 0 0 0 1px rgba(128,128,128,.22)',
            transform: selected ? 'scale(1.04)' : 'none',
            transition: 'transform .25s var(--spring-settled), box-shadow .2s var(--spring-effects)',
        }}
    >
        <svg viewBox="0 0 44 44" width="38" height="38" style={{ display: 'block', borderRadius: '50%' }} aria-hidden="true">
            <path d="M0 0 H44 V22 H0 Z" fill={top} />
            <path d="M0 22 H22 V44 H0 Z" fill={bl} />
            <path d="M22 22 H44 V44 H22 Z" fill={br} />
        </svg>
        {selected && (
            <span
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    inset: 0,
                    margin: 'auto',
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: 'var(--pri)',
                    color: 'var(--onpri)',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: '0 1px 4px rgba(0,0,0,.28)',
                }}
            >
                <Icon icon={Check} size={12} />
            </span>
        )}
    </button>
);

const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({
    theme, setTheme, keyColor, setKeyColor,
    chartStyle, setChartStyle,
    readingDecimals, setReadingDecimals,
    showHomeNextDose, setShowHomeNextDose,
    showHomeChart, setShowHomeChart,
    showHomeRecentDoses, setShowHomeRecentDoses,
    landscapeNavSide, setLandscapeNavSide,
    embedded = false,
    hideThemePicker = false,
    onBack,
}) => {
    const { t } = useTranslation();
    const [pickerOpen, setPickerOpen] = useState(false);
    const beforePickerRef = useRef<KeyColor>(keyColor);
    const lastManualColorRef = useRef<KeyColor>(keyColor === 'dynamic' ? 'pink' : keyColor);
    if (keyColor !== 'dynamic') {
        lastManualColorRef.current = keyColor;
    }

    const options = [
        { value: 'system' as const, labelKey: 'theme.system' },
        { value: 'light' as const, labelKey: 'theme.light' },
        { value: 'dark' as const, labelKey: 'theme.dark' },
    ];

    const isDark = theme === 'dark' || (
        theme === 'system' &&
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches
    );

    const dynamicSupported = isAndroidDynamicColorSupported();
    const dynamicSeed = getAndroidDynamicSeedColor();
    const isDynamic = keyColor === 'dynamic';
    const isCustom = isCustomHexColor(keyColor);
    const activeSeedHex = resolveSeedHex(keyColor);

    const presetSwatches = useMemo(
        () => KEY_COLOR_PRESETS.map(p => ({
            ...p,
            triad: getSwatchTriad(p.seed, isDark),
        })),
        [isDark],
    );

    const customTriad = useMemo(
        () => isCustom ? getSwatchTriad(keyColor, isDark) : null,
        [isCustom, keyColor, isDark],
    );

    const activeColorLabel = isDynamic
        ? t('settings.key_color.dynamic')
        : isCustom
            ? `${t('settings.key_color.custom')} · ${keyColor.toUpperCase()}`
            : t(`settings.key_color.${keyColor}`);

    const handleDynamicToggle = (enabled: boolean) => {
        if (enabled) {
            setKeyColor('dynamic');
        } else {
            const fallback = lastManualColorRef.current;
            setKeyColor(fallback === 'dynamic' ? 'pink' : fallback);
        }
    };

    const isDesktop = typeof document !== 'undefined' && document.body.classList.contains('desktop');
    const homeLayoutOptions = [
        ...(isDesktop ? [{ label: t('settings.home_show_next_dose'), checked: showHomeNextDose, onChange: setShowHomeNextDose }] : []),
        { label: t('settings.home_show_chart'), checked: showHomeChart, onChange: setShowHomeChart },
        ...(isDesktop ? [{ label: t('settings.home_show_recent'), checked: showHomeRecentDoses, onChange: setShowHomeRecentDoses }] : []),
    ];

    return (
        <div
            className={embedded ? undefined : 'pg on'}
            style={embedded
                ? { display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }
                : { maxWidth: 720, marginInline: 'auto', width: '100%' }}
        >
            {!embedded && <HeaderBack title={t('settings.theme')} onBack={onBack} backLabel={t('core.back')} />}

            {embedded ? (
                !hideThemePicker && (
                    <ConnectedButtonGroup
                        options={options.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
                        value={theme}
                        onChange={setTheme}
                        label={t('settings.theme')}
                    />
                )
            ) : (
                <SegmentedList label={t('settings.theme')}>
                    {options.map(({ value, labelKey }) => {
                        const active = theme === value;
                        return (
                            <SegmentedListItem
                                key={value}
                                title={t(labelKey)}
                                active={active}
                                leadingTone={active ? 'primary' : 'default'}
                                trailing={active ? <Icon icon={Check} size={20} /> : undefined}
                                aria-pressed={active}
                                onClick={() => setTheme(value)}
                            />
                        );
                    })}
                </SegmentedList>
            )}

            <div className="lab" style={embedded ? { margin: '2px 0 -2px' } : undefined}>{t('settings.key_color')}</div>
            <SegmentedList label={t('settings.key_color')}>
                {(dynamicSupported || isDynamic) && (
                    <div className="li" style={{ cursor: 'default' }}>
                        <div className="ic" style={{ background: isDynamic ? 'var(--pric)' : undefined, color: isDynamic ? 'var(--onpric)' : undefined }}>
                            <Icon icon={Sparkles} size={20} />
                        </div>
                        <div className="t">
                            <b>{t('settings.key_color.dynamic')}</b>
                            <span className="s" style={{ whiteSpace: 'normal' }}>
                                {dynamicSupported
                                    ? (dynamicSeed
                                        ? t('settings.key_color.dynamic_desc')
                                        : t('settings.key_color.dynamic_desc'))
                                    : t('settings.key_color.dynamic_unsupported')}
                            </span>
                        </div>
                        <Switch
                            checked={isDynamic}
                            disabled={!dynamicSupported && !isDynamic}
                            onChange={handleDynamicToggle}
                        />
                    </div>
                )}

                <div
                    className="li appearance-palette-row"
                    style={{
                        cursor: 'default',
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        gap: embedded ? 10 : 14,
                        paddingBlock: embedded ? 12 : 16,
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                        <div className="ic">
                            <Icon icon={Palette} size={20} />
                        </div>
                        <div className="t">
                            <b>{activeColorLabel}</b>
                            <span className="s">{t('settings.key_color.palette_desc')}</span>
                        </div>
                    </div>

                    <div
                        className="appearance-swatches"
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                            placeItems: 'center',
                            gap: 6,
                            paddingInline: 2,
                        }}
                    >
                        {presetSwatches.map(({ id, triad }) => (
                            <TriSwatch
                                key={id}
                                top={triad[0]}
                                bl={triad[1]}
                                br={triad[2]}
                                selected={keyColor === id}
                                label={t(`settings.key_color.${id}`)}
                                onClick={() => setKeyColor(id)}
                            />
                        ))}

                        {/* Custom colour seed picker — opens custom MD3E HCT sheet instead of browser native input */}
                        <button
                            type="button"
                            aria-label={t('settings.key_color.custom')}
                            aria-pressed={isCustom}
                            onClick={() => {
                                beforePickerRef.current = keyColor;
                                setPickerOpen(true);
                            }}
                            style={{
                                position: 'relative',
                                width: 38,
                                height: 38,
                                padding: 0,
                                borderRadius: '50%',
                                border: 'none',
                                cursor: 'pointer',
                                flexShrink: 0,
                                display: 'grid',
                                placeItems: 'center',
                                background: customTriad ? 'transparent' : 'var(--sch-h)',
                                color: 'var(--var)',
                                boxShadow: isCustom
                                    ? '0 0 0 2px var(--sc), 0 0 0 3.5px var(--pri)'
                                    : 'inset 0 0 0 1.5px var(--out)',
                                transform: isCustom ? 'scale(1.04)' : 'none',
                                transition: 'transform .25s var(--spring-settled), box-shadow .2s var(--spring-effects)',
                            }}
                        >
                            {customTriad ? (
                                <>
                                    <svg viewBox="0 0 44 44" width="38" height="38" style={{ display: 'block', borderRadius: '50%' }} aria-hidden="true">
                                        <path d="M0 0 H44 V22 H0 Z" fill={customTriad[0]} />
                                        <path d="M0 22 H22 V44 H0 Z" fill={customTriad[1]} />
                                        <path d="M22 22 H44 V44 H22 Z" fill={customTriad[2]} />
                                    </svg>
                                    <span
                                        aria-hidden="true"
                                        style={{
                                            position: 'absolute',
                                            inset: 0,
                                            margin: 'auto',
                                            width: 20,
                                            height: 20,
                                            borderRadius: '50%',
                                            background: 'var(--pri)',
                                            color: 'var(--onpri)',
                                            display: 'grid',
                                            placeItems: 'center',
                                            boxShadow: '0 1px 4px rgba(0,0,0,.28)',
                                        }}
                                    >
                                        <Icon icon={Palette} size={12} />
                                    </span>
                                </>
                            ) : (
                                <Icon icon={Palette} size={18} />
                            )}
                        </button>
                    </div>
                </div>
            </SegmentedList>

            <div className="lab" style={embedded ? { margin: '2px 0 -2px' } : undefined}>{t('settings.group.display')}</div>
            <SegmentedList label={t('settings.group.display')}>
                <div className="li" style={{ cursor: 'default' }}>
                    <div className="t">
                        <b>{t('settings.reading_decimals')}</b>
                        <span className="s" style={{ whiteSpace: 'normal' }}>{t('settings.reading_decimals_desc')}</span>
                    </div>
                    <Switch checked={readingDecimals} onChange={setReadingDecimals} label={t('settings.reading_decimals')} />
                </div>
                {embedded && (
                    <div className="li" style={{ cursor: 'default', gap: 10 }}>
                        <div className="t">
                            <b>{t('settings.landscape_nav_side')}</b>
                            <span className="s" style={{ whiteSpace: 'normal' }}>{t('settings.landscape_nav_side_desc')}</span>
                        </div>
                        <ConnectedButtonGroup
                            options={LANDSCAPE_NAV_SIDES.map(side => ({
                                value: side,
                                label: t(`settings.landscape_nav_side.${side}`),
                            }))}
                            value={landscapeNavSide}
                            onChange={setLandscapeNavSide}
                            label={t('settings.landscape_nav_side')}
                        />
                    </div>
                )}
            </SegmentedList>

            {!embedded && (
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                        <b style={{ fontSize: 16 }}>{t('settings.landscape_nav_side')}</b>
                        <p className="sub" style={{ margin: '6px 0 0', whiteSpace: 'normal' }}>
                            {t('settings.landscape_nav_side_desc')}
                        </p>
                    </div>
                    <ConnectedButtonGroup
                        options={LANDSCAPE_NAV_SIDES.map(side => ({
                            value: side,
                            label: t(`settings.landscape_nav_side.${side}`),
                        }))}
                        value={landscapeNavSide}
                        onChange={setLandscapeNavSide}
                        label={t('settings.landscape_nav_side')}
                    />
                </div>
            )}

            {embedded ? (
                <div className="appearance-home-layout-head">
                    <div className="lab" style={{ margin: 0 }}>{t('settings.home_layout')}</div>
                    <div className="appearance-chart-style-inline">
                        <span className="appearance-chart-style-label">{t('settings.chart_style')}</span>
                        <ConnectedButtonGroup
                            options={CHART_STYLES.map(s => ({ value: s, label: t(`settings.chart_style.${s}`) }))}
                            value={chartStyle}
                            onChange={setChartStyle}
                            label={t('settings.chart_style')}
                        />
                    </div>
                </div>
            ) : (
                <div className="lab">{t('settings.home_layout')}</div>
            )}
            <SegmentedList label={t('settings.home_layout')} className={embedded ? 'appearance-home-layout-list' : undefined}>
                {homeLayoutOptions.map(option => (
                    <div className="li" key={option.label} style={{ cursor: 'default' }}>
                        <div className="t">
                            <b>{option.label}</b>
                        </div>
                        <Switch checked={option.checked} onChange={option.onChange} label={option.label} />
                    </div>
                ))}
            </SegmentedList>

            {!embedded && (
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                        <b style={{ fontSize: 16 }}>{t('settings.chart_style')}</b>
                    </div>
                    <ConnectedButtonGroup
                        options={CHART_STYLES.map(s => ({ value: s, label: t(`settings.chart_style.${s}`) }))}
                        value={chartStyle}
                        onChange={setChartStyle}
                        label={t('settings.chart_style')}
                    />
                </div>
            )}

            <ColorPickerSheet
                open={pickerOpen}
                initialHex={activeSeedHex}
                isDark={isDark}
                onPreview={hex => applyMaterialTheme(hex, isDark)}
                onApply={hex => {
                    setKeyColor(hex);
                    setPickerOpen(false);
                }}
                onCancel={() => {
                    applyMaterialTheme(beforePickerRef.current, isDark);
                    setPickerOpen(false);
                }}
            />
        </div>
    );
};

export default AppearanceSettings;
