import RulerPicker from './RulerPicker'

interface Props {
  value: number
  onChange: (value: number) => void
}

// The limits match the ones the server accepts.
export const HeightRuler = (p: Props) => <RulerPicker label="Height" unit="cm" min={100} max={250} step={1} {...p} />
export const WeightRuler = (p: Props) => <RulerPicker label="Weight" unit="kg" min={30} max={300} step={0.1} {...p} />
