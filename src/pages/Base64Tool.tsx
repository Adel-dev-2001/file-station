import { Binary } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { TextConverterTool } from '@/components/TextConverterTool';
import { useBase64 } from '@/hooks/useBase64';

export default function Base64Tool() {
  const { t } = useTranslation();
  const state = useBase64();

  return (
    <TextConverterTool
      idPrefix="base64"
      icon={<Binary className="h-8 w-8" />}
      accent="cyan"
      state={state}
      labels={{
        title: t('base64Tool.title'),
        description: t('base64Tool.desc'),
        modeEncode: t('base64Tool.modeEncode'),
        modeDecode: t('base64Tool.modeDecode'),
        inputLabel: t('base64Tool.inputLabel'),
        inputPlaceholder: t('base64Tool.inputPlaceholderText'),
        outputLabel: t('base64Tool.outputLabel'),
        outputPlaceholder: t('base64Tool.outputPlaceholder'),
        copyBtn: t('base64Tool.copyBtn'),
        copied: t('base64Tool.copied'),
        swapMode: t('base64Tool.swapMode'),
      }}
    />
  );
}
