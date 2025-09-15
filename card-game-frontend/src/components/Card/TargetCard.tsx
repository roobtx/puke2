'use client'

import { useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { TargetCard as TargetCardType } from '@/types/game'
import { getTargetCardImagePath, getDatabaseImagePath, getTargetCardFallbackText } from '@/utils/cardImages'

interface TargetCardProps {
  card: TargetCardType
  isHighlighted?: boolean
  onClick?: () => void
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showTooltip?: boolean
}

export default function TargetCard({ 
  card, 
  isHighlighted = false,
  onClick,
  className = '',
  size = 'md',
  showTooltip = false 
}: TargetCardProps) {
  const [imageError, setImageError] = useState(false)

  const sizeClasses = {
    sm: 'w-12 h-16',
    md: 'w-16 h-24', 
    lg: 'w-24 h-32'
  }

  const getImageSrc = () => {
    // 添加数据验证，有问题直接不显示图片
    if (!card.value || typeof card.value !== 'number') {
      console.warn('TargetCard: 无效的value', card.value)
      return null // 返回null将强制使用文字版本
    }
    
    if (card.image_path) {
      return `/card/${card.image_path}`
    }
    
    return getTargetCardImagePath(card.value) || null
  }

  const handleImageError = () => {
    setImageError(true)
  }

  const cardMotion = {
    whileHover: { scale: 1.05, y: -2 },
    animate: isHighlighted ? { y: -4, boxShadow: "0 8px 25px rgba(0,0,0,0.2)" } : {}
  }

  return (
    <motion.div
      {...cardMotion}
      onClick={onClick}
      className={`
        relative rounded-lg border-2 shadow-md transition-all duration-200 cursor-pointer
        ${sizeClasses[size]}
        ${isHighlighted ? 'border-green-500 ring-2 ring-green-200' : 'border-orange-400'}
        bg-gradient-to-br from-orange-50 to-yellow-50 hover:shadow-lg
        ${className}
      `}
      title={showTooltip ? getTargetCardFallbackText(card.value) : undefined}
    >
      {!imageError && getImageSrc() ? (
        <div className="relative w-full h-full overflow-hidden rounded-md">
          <Image
            src={getImageSrc()!}
            alt={getTargetCardFallbackText(card.value)}
            fill
            className="object-contain"
            onError={handleImageError}
            sizes="(max-width: 768px) 48px, (max-width: 1024px) 64px, 80px"
            unoptimized
          />
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-100 to-yellow-100 rounded-md">
          <div className="text-2xl font-bold text-orange-600 mb-1">
            🎯
          </div>
          <div className="text-lg font-bold text-orange-800">
            {card.value}
          </div>
        </div>
      )}
      
      {/* Highlighted indicator */}
      {isHighlighted && (
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
          <div className="w-2 h-2 bg-white rounded-full"></div>
        </div>
      )}
      
      {/* Target value indicator */}
      <div className="absolute bottom-0 right-0 w-5 h-5 bg-orange-500 text-white text-xs font-bold flex items-center justify-center rounded-tl-md">
        {card.value}
      </div>
    </motion.div>
  )
}