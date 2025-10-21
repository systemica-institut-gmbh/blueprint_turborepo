"use client";

import * as React from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "@repo/ui/input-otp";
import { cn } from "@repo/ui/utils";

export type RecoveryCodeProps = {
  partition?: number;
  lengthPerGroup?: number;
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  'aria-invalid'?: boolean;
  showAsText?: boolean;
};

export const RecoveryCode = React.forwardRef<HTMLDivElement, RecoveryCodeProps>(
  function RecoveryCode(props, ref) {
    const {
      partition,
      lengthPerGroup,
      value,
      onChange,
      onBlur,
      'aria-invalid': ariaInvalid,
      showAsText = false,
    } = props;

    const resolvedGroupConfig = partition && lengthPerGroup
      ? Array(partition).fill(lengthPerGroup)
      : [4, 4];

    const totalLength = resolvedGroupConfig.reduce((acc, val) => acc + val, 0);

    const handleChange = (newValue: string) => {
      const uppercasedValue = newValue.toUpperCase();
      // Only allow numbers and alphabet characters
      if (/^[A-Za-z0-9]*$/.test(uppercasedValue)) {
        onChange?.(uppercasedValue);
      }
    };

    return (
      <div ref={ref}>
        {showAsText ? (
          <div className="w-full">
            <div className="px-10 sm:px-6 py-1.5 flex justify-start text-lg font-medium text-muted-strong border bg-transparent transition-colors border-input outline-none">
              {value}
            </div>
          </div>
        ) : (
          <InputOTP
            maxLength={totalLength}
            value={value}
            onChange={handleChange}
            onBlur={onBlur}
            aria-invalid={ariaInvalid}
          >
            {resolvedGroupConfig.map((groupSize, groupIdx) => {
              return (
                <React.Fragment key={groupIdx}>
                  {groupIdx > 0 && <InputOTPSeparator />}
                  <InputOTPGroup>
                    {Array.from({ length: groupSize }).map((_, idxInGroup) => {
                      const currentIndex = resolvedGroupConfig
                        .slice(0, groupIdx)
                        .reduce((sum, val) => sum + val, 0) + idxInGroup;

                      const charAtSlot = value?.[currentIndex];
                      const isFilled = !!charAtSlot;

                      const nextEmptyIndex = value?.length ?? 0;
                      const isNextEmpty = currentIndex === nextEmptyIndex;

                      return (
                        <InputOTPSlot
                          key={currentIndex}
                          index={currentIndex}
                          aria-invalid={ariaInvalid}
                          className={cn(
                            idxInGroup === groupSize - 1 && "border-r",
                            (isFilled || isNextEmpty) && "border-l"
                          )}
                        />
                      );
                    })}
                  </InputOTPGroup>
                </React.Fragment>
              );
            })}
          </InputOTP>
        )}
      </div>
    );
  }
);
