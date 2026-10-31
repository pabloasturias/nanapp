import React from 'react';
import { CareGuide } from './CareGuide';
export const BlwGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="blw" {...props}/>;
