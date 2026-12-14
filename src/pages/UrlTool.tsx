import { Link2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { TextConverterTool } from '@/components/TextConverterTool';
import { useUrlTool } from '@/hooks/useUrlTool';

export default function UrlTool() {
  const { t } = useTranslation();
  const state = useUrlTool();

  return (
    <TextConverterTool
      idPrefix="url"
      icon={<Link2 className="h-8 w-8" />}
      accent="blue"
      state={state}
      labels={{
        title: t('urlTool.title'),
        description: t('urlTool.desc'),
        modeEncode: t('urlTool.modeEncode'),
        modeDecode: t('urlTool.modeDecode'),
        inputLabel: t('urlTool.inputLabel'),
        inputPlaceholder: t('urlTool.inputPlaceholderText'),
        outputLabel: t('urlTool.outputLabel'),
        outputPlaceholder: t('urlTool.outputPlaceholder'),
        copyBtn: t('urlTool.copyBtn'),
        copied: t('urlTool.copied'),
        swapMode: t('urlTool.swapMode'),
      }}
    />
  );
}
