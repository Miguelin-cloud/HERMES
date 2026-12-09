/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-03
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import React, { useMemo, useState } from 'react';
import { Flame, Rocket } from 'lucide-react';
import {
  CustomGrainShape,
  CustomPropellant,
  GrainInput,
  MotorInput,
  NozzleInput,
  SimulationResults,
  TemperatureMode,
} from '../lib/types';
import { MotorStructureResult } from '../lib/motorStructure';
import { getAtmosphericPressurePa } from '../lib/apogee';
import {
  getEffectiveLaunchPressurePa,
  loadMissionControlAero,
  loadSavedMissionControlParams,
  parseAeroDataRaw,
  parseRailAzimuth,
} from '../lib/missionControlStorage';
import { Language } from '../lib/i18n';
import { ChamberMonteCarloPanel } from './ChamberMonteCarloPanel';
import { MonteCarloPanel } from './MonteCarloPanel';

interface MonteCarloWorkspaceProps {
  motor: MotorInput;
  nozzle: NozzleInput;
  grains: GrainInput[];
  customPropellants: CustomPropellant[];
  customGrainShapes: CustomGrainShape[];
  motorStruct: MotorStructureResult;
  results: SimulationResults | null;
  temperatureMode: TemperatureMode;
  coupledPadPatmMPa?: number;
  hasBlockingError: boolean;
  mcSyncVersion: number;
  onNavigateToMissionControl: () => void;
  primaryColor: string;
  secondaryColor: string;
  lang: Language;
  t: any;
}

type MonteCarloDomain = 'chamber' | 'flight';

export const MonteCarloWorkspace: React.FC<MonteCarloWorkspaceProps> = ({
  motor,
  nozzle,
  grains,
  customPropellants,
  customGrainShapes,
  motorStruct,
  results,
  temperatureMode,
  coupledPadPatmMPa,
  hasBlockingError,
  mcSyncVersion,
  onNavigateToMissionControl,
  primaryColor,
  secondaryColor,
  lang,
  t,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<MonteCarloDomain>('chamber');

  const mcFlightSnapshot = useMemo(() => {
    const saved = loadSavedMissionControlParams();
    const aero = loadMissionControlAero();
    const aeroParsed = parseAeroDataRaw(aero.useAeroData, aero.aeroDataRaw);
    const launchPressurePa =
      getEffectiveLaunchPressurePa(saved) ?? getAtmosphericPressurePa(saved.launchAltitude);

    return {
      saved,
      aeroParsed,
      launchPressurePa,
      totalDryMassKg: saved.emptyRocketMass + motorStruct.motorMassKg,
      rocketDiameterMm: saved.rocketDiameter || motorStruct.outerDiameterMm,
      railAzimuth: parseRailAzimuth(saved.railAzimuth),
    };
  }, [mcSyncVersion, motorStruct.motorMassKg, motorStruct.outerDiameterMm, selectedDomain]);

  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isIt = lang === 'it';

  const chamberTitle = isEs
    ? 'Cámara de Combustión (P₀ y Empuje)'
    : isFr
      ? 'Chambre de Combustion (P₀ & Poussée)'
      : isIt
        ? 'Camera di Combustione (P₀ & Spinta)'
        : 'Combustion Chamber (P₀ & Thrust)';

  const chamberDesc = isEs
    ? 'Incertidumbres del propelente (a, n, T₀, rhorat, ηc) y tolerancias de fabricación en grano y tobera (D₀, d₀, L₀, Dt₀, e).'
    : isFr
      ? 'Incertitudes propergol (a, n, T₀, rhorat, ηc) et tolérances géométriques grain/tuyère (D₀, d₀, L₀, Dt₀, e).'
      : isIt
        ? 'Incertezze propellente (a, n, T₀, rhorat, ηc) e tolleranze di fabbricazione grano/ugello (D₀, d₀, L₀, Dt₀, e).'
        : 'Propellant characterization scatter (a, n, T₀, rhorat, ηc) and grain/nozzle tolerances (D₀, d₀, L₀, Dt₀, e).';

  const flightTitle = isEs
    ? 'Vuelo, Apogeo y Dispersión XY'
    : isFr
      ? 'Vol, Apogée & Dispersion XY'
      : isIt
        ? 'Volo, Apogeo e Dispersione XY'
        : 'Flight, Apogee & Ground Dispersion';

  const flightDesc = isEs
    ? 'Viento en rampa, inclinación, coeficiente Cd, impulso total, masa seca, paracaídas y mapa de impacto.'
    : isFr
      ? 'Vent au pas de tir, angle rampe, Cd, impulsion totale, masse à vide, récupération et carte d’impact.'
      : isIt
        ? 'Vento in rampa, inclinazione, Cd, impulso totale, massa a secco, paracadute e mappa di impatto.'
        : 'Pad wind, rail tilt, drag Cd, motor impulse, dry mass, recovery deploy scatter, and XY landing map.';

  return (
    <div className="space-y-3 pb-6">
      {/* Two Selector Boxes ("Dos Cajones") */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setSelectedDomain('chamber')}
          className={`text-left p-3.5 rounded-lg border transition-all cursor-pointer flex items-start gap-3 ${
            selectedDomain === 'chamber'
              ? 'bg-primary/10 border-primary shadow-sm ring-1 ring-primary/30'
              : 'bg-card border-border hover:border-primary/45 hover:bg-muted/30'
          }`}
        >
          <div
            className={`p-2 rounded-md shrink-0 mt-0.5 ${
              selectedDomain === 'chamber'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            <Flame className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                {chamberTitle}
              </span>
              <span
                className={`text-[10px] font-mono font-semibold ${
                  selectedDomain === 'chamber' ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                {selectedDomain === 'chamber'
                  ? isEs
                    ? 'Activo'
                    : 'Active'
                  : isEs
                    ? 'Seleccionar'
                    : 'Select'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 leading-snug">{chamberDesc}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedDomain('flight')}
          className={`text-left p-3.5 rounded-lg border transition-all cursor-pointer flex items-start gap-3 ${
            selectedDomain === 'flight'
              ? 'bg-primary/10 border-primary shadow-sm ring-1 ring-primary/30'
              : 'bg-card border-border hover:border-primary/45 hover:bg-muted/30'
          }`}
        >
          <div
            className={`p-2 rounded-md shrink-0 mt-0.5 ${
              selectedDomain === 'flight'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            <Rocket className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                {flightTitle}
              </span>
              <span
                className={`text-[10px] font-mono font-semibold ${
                  selectedDomain === 'flight' ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                {selectedDomain === 'flight'
                  ? isEs
                    ? 'Activo'
                    : 'Active'
                  : isEs
                    ? 'Seleccionar'
                    : 'Select'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 leading-snug">{flightDesc}</p>
          </div>
        </button>
      </div>

      {/* Preserve state of both Monte Carlo analyses across selector switches */}
      <div className={selectedDomain === 'chamber' ? 'block' : 'hidden'}>
        <ChamberMonteCarloPanel
          motor={motor}
          nozzle={nozzle}
          grains={grains}
          customPropellants={customPropellants}
          customGrainShapes={customGrainShapes}
          motorStruct={motorStruct}
          results={results}
          temperatureMode={temperatureMode}
          effectivePatmMPa={coupledPadPatmMPa ?? motor.Pamb}
          hasBlockingError={hasBlockingError}
          primaryColor={primaryColor}
          secondaryColor={secondaryColor}
          lang={lang}
          t={t}
        />
      </div>

      <div className={selectedDomain === 'flight' ? 'block' : 'hidden'}>
        <MonteCarloPanel
          results={results}
          totalDryMassKg={mcFlightSnapshot.totalDryMassKg}
          rocketDiameterMm={mcFlightSnapshot.rocketDiameterMm}
          launchAltitudeM={mcFlightSnapshot.saved.launchAltitude}
          launchTempC={mcFlightSnapshot.saved.launchTemp}
          launchPressurePa={mcFlightSnapshot.launchPressurePa}
          machRef={mcFlightSnapshot.aeroParsed?.mach}
          cdRef={mcFlightSnapshot.aeroParsed?.cd}
          flightPathAngleDeg={mcFlightSnapshot.saved.flightPathAngle}
          railAzimuth={mcFlightSnapshot.railAzimuth}
          railLengthM={mcFlightSnapshot.saved.railLengthM}
          windSpeedMs={mcFlightSnapshot.saved.windSpeedMs}
          recoveryMode={mcFlightSnapshot.saved.recoveryMode}
          chuteDiameterM={mcFlightSnapshot.saved.chuteDiameterM}
          chuteCd={mcFlightSnapshot.saved.chuteCd}
          drogueDiameterM={mcFlightSnapshot.saved.drogueDiameterM}
          drogueCd={mcFlightSnapshot.saved.drogueCd}
          mainDeployAltM={mcFlightSnapshot.saved.mainDeployAltM}
          primaryColor={primaryColor}
          secondaryColor={secondaryColor}
          lang={lang}
          onNavigateToMissionControl={onNavigateToMissionControl}
          t={t}
        />
      </div>
    </div>
  );
};
