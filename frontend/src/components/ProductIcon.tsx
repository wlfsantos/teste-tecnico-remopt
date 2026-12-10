import BatteryChargingFullIcon from '@mui/icons-material/BatteryChargingFull';
import CableIcon from '@mui/icons-material/Cable';
import DevicesOtherIcon from '@mui/icons-material/DevicesOther';
import HeadphonesIcon from '@mui/icons-material/Headphones';
import HubIcon from '@mui/icons-material/Hub';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import PowerIcon from '@mui/icons-material/Power';
import RouterIcon from '@mui/icons-material/Router';
import SettingsInputAntennaIcon from '@mui/icons-material/SettingsInputAntenna';
import SimCardIcon from '@mui/icons-material/SimCard';
import WifiIcon from '@mui/icons-material/Wifi';
import type { SvgIconProps } from '@mui/material';

// Só visual: escolhe um ícone pelo nome do produto.
const rules: [RegExp, React.ComponentType<SvgIconProps>][] = [
  [/roteador/i, RouterIcon],
  [/chip/i, SimCardIcon],
  [/modem/i, SettingsInputAntennaIcon],
  [/repetidor|adaptador wi-?fi/i, WifiIcon],
  [/cabo/i, CableIcon],
  [/carregador/i, PowerIcon],
  [/fone/i, HeadphonesIcon],
  [/power bank|bateria/i, BatteryChargingFullIcon],
  [/switch/i, HubIcon],
  [/celular|suporte/i, PhoneAndroidIcon],
];

export function ProductIcon({ name, ...props }: { name: string } & SvgIconProps) {
  const Icon = rules.find(([pattern]) => pattern.test(name))?.[1] ?? DevicesOtherIcon;
  return <Icon {...props} />;
}
