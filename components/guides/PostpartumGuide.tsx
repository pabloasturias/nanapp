import React from 'react';
import { CareGuide } from './CareGuide';
export const PostpartumGuide: React.FC<{ onClose: () => void }> = props => <CareGuide id="postpartum" {...props}/>;
