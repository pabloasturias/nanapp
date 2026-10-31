import React from 'react';
import { CareGuide } from './CareGuide';
export const MentalGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="mental" {...props}/>;
