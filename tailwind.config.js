module.exports = Object.assign({content:["./index.html","./js/**/*.js"]}, {
            theme: {
                extend: {
                    fontFamily: { sans: ['Inter', 'sans-serif'] },
                    opacity: { '82': '0.82', '98': '0.98' },
                    transitionDelay: { '400': '400ms' },
                    colors: { aerix: { purple: '#8B5CF6', dark: '#050505', rl: '#0EA5E9', lmu: '#F97316', win: '#10B981', loss: '#EF4444' } },
                    animation: { 'fade-up': 'fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards', 'toast': 'slideIn 0.3s ease-out forwards' },
                    keyframes: { 
                        fadeUp: { '0%': { opacity: '0', transform: 'translateY(20px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
                        slideIn: { '0%': { transform: 'translateX(100%)', opacity: '0' }, '100%': { transform: 'translateX(0)', opacity: '1' } }
                    }
                }
            }
        });
