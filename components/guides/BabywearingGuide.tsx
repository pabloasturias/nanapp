import React from 'react';
import { CareGuide } from './CareGuide';
export const BabywearingGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="babywear" {...props}/>;
